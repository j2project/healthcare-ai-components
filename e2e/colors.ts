import type { Page } from '@playwright/test';
import type { ByEye, Layer, MustShow } from '../src/pairs';

/** What the list in tokens/pairs.json says about parts of a page. */
export interface Parts {
  readonly byEye: readonly ByEye[];
  readonly mustShow: readonly MustShow[];
}

/** One mark that the browser has painted, with the layers behind it, from the page up. */
export interface Found {
  what: string;
  kind: 'text' | 'large' | 'mark';
  color: string;
  layers: Layer[];
  /** What the mark was painted on first, when that isn't the same as what it is seen against. */
  on?: string;
  /** The part that has to show, from the list, if this is what carries its meaning. */
  telling?: string;
  /** That part is on the screen, and what carries its meaning isn't. */
  gone?: boolean;
  /** Why no calculation can answer for it. */
  unclear?: string;
  /** The entry on the list for the eye that covers it, by its selector. */
  asked?: string;
}

/**
 * Reads the computed color of every text, line, symbol and area on the screen.
 * It returns raw values only. The math is in src/pairs.ts, where unit tests can reach it.
 */
export const collect = (page: Page, { byEye, mustShow }: Parts) =>
  page.evaluate(
    ([questions, parts]): Found[] => {
      const skip = questions.filter((q) => q.ownColors).map((q) => q.selector ?? '');
      const found = new Map<string, Found>();
      /** For things that have no single color. Whatever stands here is never measured. */
      const PICTURES =
        'img, picture, video, audio, canvas, iframe, object, embed, select, progress, meter';
      const UNKNOWN = 'rgb(0, 0, 0)';
      const CLEAR = 'rgba(0, 0, 0, 0)';
      /** With no color at all. Black ends in a zero too, so the fourth number has to be there. */
      const clear = (c: string) => c === 'transparent' || /^rgba\(.*, 0\)$|\/ 0\)$/.test(c);
      const say = (el: Element): string => {
        const name = el.getAttribute('class')?.split(' ')[0];
        const svg = el instanceof SVGElement ? el.ownerSVGElement : null;
        return (svg ? `${say(svg)} ` : '') + el.tagName.toLowerCase() + (name ? `.${name}` : '');
      };

      /* What lies behind: every element from the page up to this one. */
      interface Behind {
        layers: Layer[];
        unclear?: string;
      }
      const known = new Map<Element, Behind>();
      const floats = (el: Element, s: CSSStyleDeclaration) =>
        s.position === 'fixed' || el.matches(':popover-open, dialog:modal');
      const pictured = (s: CSSStyleDeclaration) =>
        s.backgroundImage !== 'none' ||
        s.borderImageSource !== 'none' ||
        s.maskImage !== 'none' ||
        (s.display === 'list-item' && s.listStyleImage !== 'none') ||
        s.content.includes('url(');
      const filtered = (s: CSSStyleDeclaration) =>
        s.mixBlendMode !== 'normal' || s.filter !== 'none' || s.backdropFilter !== 'none';
      /** One more element, or one of its generated parts, on top of what is there. */
      function onto(below: Behind, s: CSSStyleDeclaration, floating: boolean): Behind {
        const layers = [...below.layers, { color: s.backgroundColor, opacity: Number(s.opacity) }];
        let { unclear } = below;
        const solid = !clear(s.backgroundColor) && !/(?:,|\/) ?0?\.\d+\)$/.test(s.backgroundColor);
        if (floating) unclear = 'floats over whatever is there';
        // A solid color covers all that is unclear below it, unless the whole element is see-through.
        if (solid && s.opacity === '1') unclear = undefined;
        if (pictured(s)) unclear = 'on a picture';
        if (filtered(s)) unclear = 'changed by a filter';
        return { layers, ...(unclear ? { unclear } : {}) };
      }
      /** What is around an element. It fades with the element, and a filter changes what stands out from it. */
      function around(outside: Behind, s: CSSStyleDeclaration): Behind {
        const unclear = filtered(s) ? 'changed by a filter' : outside.unclear;
        return {
          layers: [...outside.layers, { color: CLEAR, opacity: Number(s.opacity) }],
          ...(unclear ? { unclear } : {}),
        };
      }
      function behind(el: Element | null): Behind {
        if (!el) return { layers: [] };
        const before = known.get(el);
        if (before) return before;
        const s = getComputedStyle(el);
        const all = onto(behind(el.parentElement), s, floats(el, s));
        known.set(el, all);
        return all;
      }

      let current: Element = document.body;
      /** The parts from the list that the current element is, and everything that it has painted so far. */
      let telling: readonly MustShow[] = [];
      let drawn = new Set<string>();
      /** `spot` says what of the element it is: nothing for its text, or "border-top", "::after area" and so on. */
      const keep = (
        spot: string,
        kind: Found['kind'],
        color: string,
        back: Behind,
        why?: string,
        on?: string,
      ) => {
        // A mark without a color isn't there. A text without one is a text that nobody can read.
        if (kind === 'mark' && clear(color)) return;
        drawn.add(spot);
        const tells = telling.find((t) => spot.startsWith(t.paint))?.what;
        const label = spot.replace(/border-\w+/, 'border') + (on === undefined ? '' : ', outside');
        const what = say(current) + (label === '' || label.startsWith('::') ? label : ` ${label}`);
        const unclear = back.unclear ?? why;
        const asked =
          unclear &&
          questions.find((q) => q.selector && !q.ownColors && current.closest(q.selector))
            ?.selector;
        // Layers that paint nothing don’t count, so the same thing in two places is found once.
        const layers = back.layers.filter((l) => !clear(l.color) || l.opacity < 1);
        const entry = {
          what,
          kind,
          color,
          layers,
          ...(unclear ? { unclear } : {}),
          ...(on ? { on } : {}),
          ...(tells ? { telling: tells } : {}),
          ...(asked ? { asked } : {}),
        };
        const key = JSON.stringify([kind, color, layers, on, tells, unclear && what]);
        if (!found.has(key)) found.set(key, entry);
      };
      /** A part that has to show, and that hasn't painted what carries its meaning, or not on every side. */
      function notDrawn() {
        for (const { what: part, paint } of telling) {
          const wanted = paint.endsWith('border')
            ? ['top', 'right', 'bottom', 'left'].map((side) => `${paint}-${side}`)
            : [paint];
          if (wanted.every((w) => drawn.has(w))) continue;
          const entry = { what: say(current), color: CLEAR, layers: [], telling: part, gone: true };
          found.set(JSON.stringify([entry.what, part, 'gone']), { ...entry, kind: 'mark' });
        }
      }
      /** Another element, neither around this one nor inside it, that paints between it and what we take as its back. */
      function stranger(el: Element) {
        const r = el.getBoundingClientRect();
        const stack = document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const at = stack.indexOf(el);
        if (at < 0) return undefined;
        for (const other of stack.slice(at)) {
          const o = getComputedStyle(other);
          const paints = !clear(o.backgroundColor) || pictured(o) || other.matches(PICTURES);
          if (!other.contains(el) && !el.contains(other) && paints && !(el instanceof SVGElement))
            return 'lies over another element';
          if (other.contains(el) && paints) return undefined;
        }
        return undefined;
      }

      /** `of` is empty for the element itself, or names one of its generated parts. */
      function edges(of: string, s: CSSStyleDeclaration, inside: Behind, beyond: Behind) {
        const outside = around(beyond, s);
        if (pictured(s))
          keep(of.trimEnd(), 'mark', UNKNOWN, { layers: [] }, 'a picture or a color that changes');
        for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
          if (parseFloat(s[`border${side}Width`]) === 0) continue;
          const color = s[`border${side}Color`];
          const spot = `${of}border-${side.toLowerCase()}`;
          keep(spot, 'mark', color, inside);
          // Seen from outside, the line still lies on its own element, if that one paints anything.
          keep(
            spot,
            'mark',
            color,
            outside,
            undefined,
            clear(s.backgroundColor) ? CLEAR : s.backgroundColor,
          );
        }
        if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0)
          keep(
            `${of}outline`,
            'mark',
            s.outlineColor,
            parseFloat(s.outlineOffset) < 0 ? inside : outside,
          );
        // A shadow without a blur is a line: all around, or on the side to which it is moved.
        for (const [, color = '', x, y, blur, spread, inset] of s.boxShadow.matchAll(
          /([a-z-]+\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (-?[\d.]+)px( inset)?/g,
        ))
          if (Number(blur) === 0 && [x, y, spread].some((n) => Number(n) !== 0))
            keep(`${of}ring`, 'mark', color, inset ? inside : outside);
        if (s.columnRuleStyle !== 'none' && parseFloat(s.columnRuleWidth) > 0)
          keep(`${of}line between columns`, 'mark', s.columnRuleColor, inside);
        keep(`${of}area`, 'mark', s.backgroundColor, outside);
      }

      const modal = [...document.querySelectorAll('dialog:modal')].at(-1);
      for (const el of (modal ?? document.body).querySelectorAll('*')) each(el);
      if (modal) each(modal);

      /** The color inside the letters. It's the color of the text, unless a style says something else. */
      function ink(s: CSSStyleDeclaration) {
        return s.webkitTextFillColor || s.color;
      }
      function ownLetters(el: Element, s: CSSStyleDeclaration) {
        const other = (['::first-letter', '::first-line'] as const).some((part) => {
          const p = getComputedStyle(el, part);
          return ink(p) !== ink(s) || (!clear(p.backgroundColor) && p.backgroundColor !== '');
        });
        return other || parseFloat(s.webkitTextStrokeWidth) > 0 || s.textShadow !== 'none'
          ? 'letters with an outline, a shadow or a part of their own'
          : undefined;
      }

      function each(el: Element) {
        current = el;
        drawn = new Set();
        telling = [];
        if (el.matches('script, style, noscript, option') || skip.some((q) => el.closest(q)))
          return;
        const s = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        if (
          s.visibility !== 'visible' ||
          (box.width === 0 && box.height === 0) ||
          // A straight line in a drawing has no width or no height of its own. Everything else has both, or isn't there.
          (!(el instanceof SVGElement) && Math.min(box.width, box.height) < 0.5)
        )
          return;
        if (el.closest('.vh') || (el.closest('.skip') && !el.matches(':focus'))) return;
        telling = parts.filter((p) => el.matches(p.selector));
        if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) {
          drawing(el, s);
          notDrawn();
          return;
        }
        const inside = behind(el);
        const outside = behind(el.parentElement);
        const floating = floats(el, s) ? 'floats over whatever is there' : undefined;
        edges('', s, inside, floating ? { layers: outside.layers, unclear: floating } : outside);
        if (el instanceof SVGSVGElement) return;
        if (el.matches(PICTURES))
          keep('', 'mark', UNKNOWN, { layers: [] }, 'a picture, or drawn by the browser');

        const small = (size: string, weight: string) =>
          parseFloat(size) < 24 && !(parseFloat(size) >= 18.66 && Number(weight) >= 700);
        const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
        const field = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
        if (field && ['radio', 'checkbox', 'range', 'file'].includes(el.type))
          keep(
            '',
            'mark',
            s.accentColor === 'auto' ? s.color : s.accentColor,
            inside,
            'drawn by the browser',
          );
        else if (text || (field && el.value))
          keep(
            '',
            small(s.fontSize, s.fontWeight) ? 'text' : 'large',
            ink(s),
            inside,
            stranger(el) ?? ownLetters(el, s),
          );
        if (field && el.placeholder) {
          const p = getComputedStyle(el, '::placeholder');
          keep('placeholder', 'text', ink(p), around(inside, p));
        }
        if (s.textDecorationLine !== 'none' && s.textDecorationColor !== ink(s))
          keep('underline', 'mark', s.textDecorationColor, inside);

        for (const pseudo of ['::before', '::after', '::marker'] as const) {
          const p = getComputedStyle(el, pseudo);
          if (pseudo === '::marker') {
            if (s.display === 'list-item' && s.listStyleType !== 'none')
              keep(pseudo, 'text', ink(p), inside);
            continue;
          }
          if (p.content === 'none' || p.content === 'normal' || p.display === 'none') continue;
          const own = onto(inside, p, p.position === 'fixed');
          edges(`${pseudo} `, p, own, inside);
          if (!/^["']{2}$/.test(p.content))
            keep(pseudo, small(p.fontSize, p.fontWeight) ? 'text' : 'large', ink(p), own);
        }
        notDrawn();
      }

      function drawing(el: SVGElement, s: CSSStyleDeclaration) {
        if (el instanceof SVGGeometryElement) shape(el, s);
        else if (el.matches('text, image, use, foreignObject'))
          keep('', 'mark', UNKNOWN, { layers: [] }, 'text or a picture inside a drawing');
      }

      function shape(el: SVGGeometryElement, s: CSSStyleDeclaration) {
        const svg = el.ownerSVGElement;
        if (!svg) return;
        const on = behind(svg);
        // A shape and its groups can each be see-through. Shapes lie on each other, so no single color is left to measure.
        const faded = (part: string) => {
          for (let e: Element | null = el; e && e !== svg; e = e.parentElement) {
            const o = getComputedStyle(e);
            if (o.opacity !== '1' || filtered(o) || o.maskImage !== 'none')
              return 'a see-through part of a drawing';
          }
          return part === '1' ? undefined : 'a see-through part of a drawing';
        };
        const box = el.getBoundingClientRect();
        const layers = [...on.layers];
        // Shapes that were drawn before, with this one inside them.
        for (const other of svg.querySelectorAll('*')) {
          if (other === el) break;
          const o = other.getBoundingClientRect();
          const fill = getComputedStyle(other).fill;
          const around =
            o.left <= box.left &&
            o.right >= box.right &&
            o.top <= box.top &&
            o.bottom >= box.bottom;
          if (other instanceof SVGGeometryElement && around && fill !== 'none')
            layers.push({ color: fill, opacity: 1 });
        }
        const here: Behind = { ...on, layers };
        if (s.fill !== 'none') keep('fill', 'mark', s.fill, here, faded(s.fillOpacity));
        if (s.stroke !== 'none') {
          keep('stroke', 'mark', s.stroke, here, faded(s.strokeOpacity));
          // The line around a filled shape also meets the filling.
          if (s.fill !== 'none')
            keep(
              'stroke',
              'mark',
              s.stroke,
              { ...here, layers: [...layers, { color: s.fill, opacity: 1 }] },
              faded(s.strokeOpacity),
            );
        }
      }
      return [...found.values()];
    },
    [byEye, mustShow] as const,
  );
