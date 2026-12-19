# EYNS apps: how we work in this repo

Single-file HTML apps served by GitHub Pages from `main`: `pos.html`, `catering.html` (Events Builder), `employee.html` (Staff), `portal.html`, `apps.html`, `sw.js`.
The Google Apps Script scripts (POS, Employee, Quotes_Log) are NOT in this repo. They are pasted and deployed by hand in Apps Script.

## Rules
- Never commit straight to `main`. `main` is the live site, so it must always be a working version.
- One branch per feature or fix: `feature/<name>` or `fix/<name>`. Keep long work on its branch.
- One pull request per branch, in plain words: what changed, what was tested, what could not be tested.
- To undo a change that went live: open the merged pull request and press **Revert**. That gives a new pull request that restores the last working version.
- Branch `baseline/pr161` is a frozen copy of the last known good version before this workflow started (POS build pr-161). Never change it.

## Code notes
- `pos.html` carries a build marker, text "app build pr-NN". Raise NN with every change to `pos.html`.
- When a change needs a new script version, say so at the top of the pull request ("Needs POS script vNN"). Merge only after that script is deployed as a New version of the same deployment.
