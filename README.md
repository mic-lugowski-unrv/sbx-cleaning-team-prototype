# SBX Connect - Manage Cleaning Team prototype

Hi-fi interactive prototype of the **Manage Cleaning Team** drawer (Shifts > Plan) for SBX Connect.
It covers weekday chip states, chip menus, tooltips, absences and moving a cleaner who is
assigned to task plans of another, overlapping shift.

## Run it

Open `index.html` in a browser. No build step, no dependencies.

If GitHub Pages is on for this repo, the prototype is also at
`https://mic-lugowski-unrv.github.io/sbx-cleaning-team-prototype/`.

## What it shows

- **Chip states:** assigned every week, not assigned, assigned one time only, skipped once,
  disabled (absent), conflict with another shift.
- **Chip menus:** two actions per chip (this date only / every weekday from this date).
- **Tooltips** explaining every state, absence dates and truncated skills.
- **Conflicts:** a cleaner assigned to task plans of another overlapping shift. Assigning them
  here opens a confirmation listing the task plans that lose them, with headcount before and after.
  The move removes them from all task plans of that shift on that day or pattern.
- **Prototype Controls** (left panel, not part of the design): plan days, absences, skill length, reset.

## Data model assumed

- Cleaners are assigned to **task plans**, never directly to a shift.
  A shift instance pulls cleaners from its task plans.
- The drawer edits one task plan (Baggage claim restrooms) of one shift instance
  (Morning, Wednesday 11/18/26, 6:00 AM - 2:00 PM, Super Fancy Hotel).
- Chips show only the days the task plan has tasks. Headcount (x/3) is per task plan.
- A conflict is an assignment to a task plan of another shift that overlaps in time.

## Repository layout

| Path | What it is |
| --- | --- |
| `index.html` | The prototype. Generated, do not edit by hand. |
| `runtime.js` | Small renderer for the template (`{{holes}}`, `sc-if`, `sc-for`, event handlers, state). |
| `src/Main.dc.html` | Source: styles, markup template and logic. |
| `tools/build.py` | Builds `index.html` from the source. |

## Change it

Edit `src/Main.dc.html`, then rebuild:

```sh
python3 tools/build.py
```
