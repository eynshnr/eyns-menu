# EYNS apps: how we work in this repo

Public pages served by GitHub Pages from `main`: `index.html` (menu), `info.html` (catering packages), `rooms.html` (room rates), and `assets/`.
The staff apps live in the eyns-apps repo (https://eynshnr.github.io/eyns-apps/). `pos.html`, `catering.html`, `employee.html`, `portal.html` and `apps.html` here only forward old links there.

## Rules
- Never commit straight to `main`. `main` is the live site, so it must always be a working version.
- One branch per feature or fix: `feature/<name>` or `fix/<name>`. Keep long work on its branch.
- One pull request per branch, in plain words: what changed, what was tested, what could not be tested.
- To undo a change that went live: open the merged pull request and press **Revert**. That gives a new pull request that restores the last working version.
- Branch `baseline/pr161` is a frozen copy of the last known good version before this workflow started (POS build pr-161). Never change it.
