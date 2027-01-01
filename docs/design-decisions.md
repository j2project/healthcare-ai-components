# Design decisions: Healthcare AI Components

Each row gives the choice, what was turned down, and what the choice gives up. Choices about how the tokens are built and checked are in the [decision records](adr/README.md).

| # | Decision | Turned down | Why | What it gives up |
|---|---|---|---|---|
| 1 | Teal means “the evidence is there” and nothing else | Teal buttons, as on the J2Pro site | A color with two meanings has none | Prototype buttons look plainer than the site’s |
| 2 | A dashed line marks AI text | A sparkle icon | The line can change when a person checks the text. A sparkle can’t | People have to learn it, so words say it too |
| 3 | Buttons require an explanation in their type | A guideline | Guidelines get skipped when people are busy | More words to write |
| 4 | Only news bounces | A light bounce on everything | If everything bounces, nothing stands out | Less playful |
| 5 | Each app keeps a copy of the system | An npm package | Anyone can download one repo and run it | Copies can drift, so a script checks them |
| 6 | Notifications with Undo don’t time out | The same six seconds for all | Some people need longer to read, reach or notice | People close them by hand |
| 7 | One file of live examples feeds the site and Storybook | Separate examples for each | One example to keep right | Storybook shows fewer variations |
| 8 | Icons have one filled part | Fully outlined icons | The filled part takes on the color of its meaning | Each icon takes longer to draw |
| 9 | On buttons and dialogs, a second click counts only on the thing the first click landed on | A short pause before new buttons work | A pause gets in everyone’s way, and people double-click at different speeds | The library has to watch every click on the page. Very fast clicks on a button that is replaced each time count once. Tabs and links aren’t covered |
| 10 | “Not for clinical use” stays unless an app replaces it | No notice until an app adds one | A forgotten notice does more harm in health than a wrong one elsewhere | An app about something else has to remember to change it |
| 11 | The library’s opening band stays neutral | A color of its own, like the four apps | Here the parts should bring the color | It looks plainer than the apps |
| 12 | Two notifications at most, but never at the cost of Undo or a problem | The two newest, whatever they are | People can’t act on a message that was pushed away | More than two can show when several need an answer |
| 13 | Lint rules that read the types | The faster basic rules | They find code that a change made unnecessary or unsafe | Linting takes a few seconds longer |
| 14 | Compact changes the space between things, not the size of targets or text | Smaller buttons and text | Dense screens are used in a hurry, by people with all kinds of hands and eyes | It saves less space than people expect |
| 15 | Pairs are shown as they’re used: text on its card, a line on its background | Two color squares and a number | People see whether they can read it | Takes more room |
| 16 | A pair that can’t be measured is listed as a question | Leaving it out | What is left out looks like it’s fine | The list never looks finished |
| 17 | The page says how many pairs were checked, and what that doesn’t say | “WCAG compliant” | Pairs are one part of one criterion | Less impressive |
| 18 | The switches for theme and density sit beside the examples | Only in the header | People want to see the same part change | Two places for the theme |
| 19 | The pairs have a page of their own, linked from Foundations | A fourth item in the navigation, or a long table at the end of Foundations | Few people look for it, and they need room for it | It’s one click deeper |
| 20 | An app prepares its page heading before the keyboard goes there | The heading gets the focus in every app at once | An app that takes the new copy keeps working as before, and its own tests stay right | Each app has to add one attribute to its headings |
| 21 | Tabs wrap when there is no room | One row that can be swiped, with no scroll bar | On a phone, some tabs were out of sight and nothing said so | Two or three rows take room on a small screen |
