# Design decisions: Healthcare AI Components

Each row gives the choice, what was turned down, and what the choice gives up.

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
