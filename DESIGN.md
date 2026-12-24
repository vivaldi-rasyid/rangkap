# Design

Who it is for: people who share a home, usually on a phone, standing in a shop or a kitchen. Two questions are on their mind: what still has to be done, and who paid for what.

Energy 3 on the first page, 2 inside the app. Rhythm 2. Motion 2.

## The idea

Indonesian shops write sales on a *nota rangkap*: a pad of thin sheets, white, pink and yellow. You write on the top sheet and the ink goes through to the copies underneath.

Rangkap works the same way. A line is written once, on the white sheet. What it cost goes through to the pink sheet, and who shares it goes through to the yellow one. The interface is that pad, opened up:

- The three sheets fill the screen edge to edge. There is no desk, no cards and no sidebar.
- A line keeps its height across all three sheets, so the eye can follow it from the job to the money to the split.
- What hasn't happened yet is written thin and says "about". What has happened is written firmly.

## Colour

Ink on paper. One ink, three papers, one red.

| | Hex | What it means |
| --- | --- | --- |
| White | `#ffffff` | To do |
| Pink | `#f7bfd0` | Money |
| Yellow | `#f9e58c` | Split |
| Carbon ink | `#241d6b` | Everything that is written, and the binding at the top |
| Red | `#b01027` | Printed line numbers, as on a real pad, and overdue dates, which also say "overdue" |

- The papers are never used for anything else. No yellow warnings, no pink buttons.
- Every pair above passes WCAG AA for normal text. Thin ink is `#4f4887`, which passes on all three papers too.
- There is one theme, because the colour of the paper is what tells the sheets apart.

## Type

Two voices, as on a real pad. What the printer put there is Archivo, a plain grotesque in the style of printed forms. What people wrote is Shantell Sans, a handwriting face made to stay readable at small sizes. Amounts are in Archivo with figures of equal width, because they have to line up and never be misread.

## Words

The Indonesian is written for people in a *kos*, not translated line by line: the house becomes the kos, payday becomes the day money comes in (pay, or an allowance from home), and amounts use dots and can be typed as "45rb". The button that changes the language names the other one in that language.

## Shape and space

- Paper has square corners. Only the tick boxes and fields have a slight rounding, so they look like things you can use.
- Sheets are separated by a dashed line, where a pad tears.
- Lines are thin rules, as on the form. No shadows, except under a form that lies on top of the pad.

## Three widths

- Wide: all three sheets side by side.
- Medium: the white sheet stays, and one copy lies next to it.
- Phone: one sheet at a time, with three coloured tabs at the bottom, within reach of the thumb.

## Motion

When a line is ticked, the writing goes through: first pink, then yellow. It shows that one action filled in three places. Nothing else moves, and nothing moves for people who ask for less motion.

## Mark

One tick, printed three times, each copy lighter than the last.
