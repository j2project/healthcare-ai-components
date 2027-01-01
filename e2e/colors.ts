import type { Page } from '@playwright/test';
import type { ByEye, Layer } from '../src/pairs';

/** One mark that the browser has painted, with the layers behind it, from the page up. */
export interface Found {
  what: string;
  kind: 'text' | 'large' | 'mark';
  color: string;
  layers: Layer[];
  /** What the mark was painted on first, when that isn't the same as what it is seen against. */
  on?: string;
  /** Why no calculation can answer for it. */
  unclear?: string;
  /** The entry on the list for the eye that covers it, by its selector. */
  asked?: string;
}

/**
 * Reads the computed color of every text, line, symbol and area on the screen.
 * It returns raw values only. The math is in src/pairs.ts, where unit tests can reach it.
 */
export const collect = (page: Page, byEye: readonly ByEye[]) =>
  page.evaluate((questions): Found[] => {
    const skip = questions.filter((q) => q.ownColors).map((q) => q.selector ?? '');
    const found = new Map<string, Found>();
    const clear = (c: string) => c === 'transparent' || /(?:,|\/) ?0\)$/.test(c);
    const say = (el: Element) => {
      const name = el.getAttribute('class')?.split(' ')[0];
      return el.tagName.toLowerCase() + (name ? `.${name}` : '');
    };

    /* What lies behind: every element from the page up to this one. */
    interface Behind {
      layers: Layer[];
      unclear?: string;
    }
    const known = new Map<Element, Behind>();
    const floats = (el: Element, s: CSSStyleDeclaration) =>
      s.position === 'fixed' || el.matches(':popover-open, dialog:modal');
    function behind(el: Element | null): Behind {
      if (!el) return { layers: [] };
      const before = known.get(el);
      if (before) return before;
      const s = getComputedStyle(el);
      const below = behind(el.parentElement);
      const layers = [...below.layers, { color: s.backgroundColor, opacity: Number(s.opacity) }];
      let { unclear } = below;
      const solid = !clear(s.backgroundColor) && !/(?:,|\/) ?0?\.\d+\)$/.test(s.backgroundColor);
      if (floats(el, s)) unclear = 'floats over whatever is there';
      // A solid color covers all that is unclear below it, unless the whole element is see-through.
      if (solid && s.opacity === '1') unclear = undefined;
      if (s.backgroundImage !== 'none' || s.borderImageSource !== 'none') unclear = 'on a picture';
      if (s.mixBlendMode !== 'normal' || s.filter !== 'none' || s.backdropFilter !== 'none')
        unclear = 'changed by a filter';
      const all: Behind = { layers, ...(unclear ? { unclear } : {}) };
      known.set(el, all);
      return all;
    }
    let current: Element = document.body;
    const keep = (
      what: string,
      kind: Found['kind'],
      color: string,
      back: Behind,
      why?: string,
      on?: string,
    ) => {
      if (clear(color)) return;
      const unclear = back.unclear ?? why;
      const asked =
        unclear &&
        questions.find((q) => q.selector && !q.ownColors && current.closest(q.selector))?.selector;
      // Layers that paint nothing don’t count, so the same thing in two places is found once.
      const layers = back.layers.filter((l) => !clear(l.color) || l.opacity < 1);
      const entry = {
        what,
        kind,
        color,
        layers,
        ...(unclear ? { unclear } : {}),
        ...(on ? { on } : {}),
        ...(asked ? { asked } : {}),
      };
      const key = JSON.stringify([kind, color, layers, on, unclear && what]);
      if (!found.has(key)) found.set(key, entry);
    };
    /** Another element, neither around this one nor inside it, that paints between it and what we take as its back. */
    function stranger(el: Element) {
      const r = el.getBoundingClientRect();
      const stack = document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      const at = stack.indexOf(el);
      if (at < 0) return undefined;
      for (const other of stack.slice(at)) {
        const paints = !clear(getComputedStyle(other).backgroundColor);
        if (!other.contains(el) && !el.contains(other) && paints && !(el instanceof SVGElement))
          return 'lies over another element';
        if (other.contains(el) && paints) return undefined;
      }
      return undefined;
    }

    function edges(what: string, s: CSSStyleDeclaration, inside: Behind, outside: Behind) {
      for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
        if (parseFloat(s[`border${side}Width`]) === 0) continue;
        const color = s[`border${side}Color`];
        keep(`${what} border`, 'mark', color, inside);
        // Seen from outside, the line still lies on its own element, if that one paints anything.
        keep(
          `${what} border, outside`,
          'mark',
          color,
          outside,
          undefined,
          clear(s.backgroundColor) ? undefined : s.backgroundColor,
        );
      }
      if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0)
        keep(
          `${what} outline`,
          'mark',
          s.outlineColor,
          parseFloat(s.outlineOffset) < 0 ? inside : outside,
        );
      // A shadow without a blur is a line.
      for (const m of s.boxShadow.matchAll(
        /((?:rgba?|color)\([^)]*\)) 0px 0px 0px ([\d.]+)px( inset)?/g,
      ))
        if (m[1] && Number(m[2]) > 0) keep(`${what} ring`, 'mark', m[1], m[3] ? inside : outside);
      if (!clear(s.backgroundColor)) keep(`${what} area`, 'mark', s.backgroundColor, outside);
    }

    const modal = [...document.querySelectorAll('dialog:modal')].at(-1);
    for (const el of (modal ?? document.body).querySelectorAll('*')) each(el);
    if (modal) each(modal);

    function each(el: Element) {
      current = el;
      if (el.matches('script, style, noscript, option') || skip.some((q) => el.closest(q))) return;
      const s = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      if (
        s.visibility !== 'visible' ||
        box.width < 1.5 ||
        box.height + parseFloat(s.strokeWidth || '0') < 1.5
      )
        return;
      if (el.closest('.vh') || (el.closest('.skip') && !el.matches(':focus'))) return;
      const what = say(el);
      if (el instanceof SVGElement) {
        if (el instanceof SVGGeometryElement) shape(el, s);
        return;
      }
      const inside = behind(el);
      const outside = behind(el.parentElement);
      const floating = floats(el, s) ? 'floats over whatever is there' : undefined;
      edges(what, s, inside, floating ? { layers: outside.layers, unclear: floating } : outside);

      const small = (size: string, weight: string) =>
        parseFloat(size) < 24 && !(parseFloat(size) >= 18.66 && Number(weight) >= 700);
      const text = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
      const field = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
      if (field && ['radio', 'checkbox', 'range', 'file'].includes(el.type))
        keep(
          what,
          'mark',
          s.accentColor === 'auto' ? s.color : s.accentColor,
          inside,
          'drawn by the browser',
        );
      else if (text || (field && el.value))
        keep(
          what,
          small(s.fontSize, s.fontWeight) ? 'text' : 'large',
          s.color,
          inside,
          stranger(el),
        );
      if (field && el.placeholder)
        keep(`${what} placeholder`, 'text', getComputedStyle(el, '::placeholder').color, inside);

      for (const pseudo of ['::before', '::after', '::marker'] as const) {
        const p = getComputedStyle(el, pseudo);
        if (pseudo === '::marker') {
          if (s.display === 'list-item' && s.listStyleType !== 'none')
            keep(`${what}${pseudo}`, 'text', p.color, inside);
          continue;
        }
        if (p.content === 'none' || p.content === 'normal' || p.display === 'none') continue;
        const own: Behind = {
          ...inside,
          layers: [...inside.layers, { color: p.backgroundColor, opacity: Number(p.opacity) }],
        };
        edges(what + pseudo, p, own, inside);
        if (!/^["']{2}$/.test(p.content))
          keep(what + pseudo, small(p.fontSize, p.fontWeight) ? 'text' : 'large', p.color, own);
      }
    }

    function shape(el: SVGGeometryElement, s: CSSStyleDeclaration) {
      const svg = el.ownerSVGElement;
      if (!svg) return;
      const on = behind(svg.parentElement);
      const box = el.getBoundingClientRect();
      const layers = [...on.layers];
      // Shapes that were drawn before, with this one inside them.
      for (const other of svg.querySelectorAll('*')) {
        if (other === el) break;
        const o = other.getBoundingClientRect();
        const fill = getComputedStyle(other).fill;
        const around =
          o.left <= box.left && o.right >= box.right && o.top <= box.top && o.bottom >= box.bottom;
        if (other instanceof SVGGeometryElement && around && fill !== 'none')
          layers.push({ color: fill, opacity: 1 });
      }
      const here: Behind = { ...on, layers };
      const what = `${say(svg)} ${say(el)}`;
      if (s.fill !== 'none') keep(`${what} fill`, 'mark', s.fill, here);
      if (s.stroke !== 'none') {
        keep(`${what} stroke`, 'mark', s.stroke, here);
        // The line around a filled shape also meets the filling.
        if (s.fill !== 'none')
          keep(`${what} stroke`, 'mark', s.stroke, {
            ...here,
            layers: [...layers, { color: s.fill, opacity: 1 }],
          });
      }
    }
    return [...found.values()];
  }, byEye);
