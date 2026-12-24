# EYNS apps: how we work in this repo

Public pages served by GitHub Pages from `main`: `index.html` (menu), `info.html` (catering packages), `rooms.html` (room rates), and `assets/`.
The staff apps live in the eyns-apps repo (https://eynshnr.github.io/eyns-apps/).

## Rules
- Never commit straight to `main`. `main` is the live site, so it must always be a working version.
- One branch per feature or fix: `feature/<name>` or `fix/<name>`. Keep long work on its branch.
- One pull request per branch, in plain words: what changed, what was tested, what could not be tested.
- To undo a change that went live: open the merged pull request and press **Revert**. That gives a new pull request that restores the last working version.
- Branch `baseline/pr161` is a frozen copy of the last known good version before this workflow started (POS build pr-161). Never change it.

## Testing by the owner
Claude's tests run on a copy (a test version of the script and fake data in a browser). They never touch the real sheet, devices, printers or Apps Script. So every change must also be tested by the owner or a staff member before and after it goes live.
- Every pull request, and every reply that delivers a change, ends with **How to test it yourself**:
  - short numbered steps on a real device;
  - which device and which screen;
  - what you should see if it works, and what means it failed;
  - how to undo a test entry (for example a test sale, then void it with reason "test entry").
- Name what Claude could not test (the real sheet, Android or Samsung browsers, printers, the installed app, offline on a real network).
- For a script change, include a test right after the New version is deployed.
- If the owner leans on Claude to test everything ("just test it all", "I'll merge without checking", "you check the sheet for me"), Claude still does the checks it can. It then warns plainly, once per request, about the risks:
  - Claude can't see the real devices, printers, network or staff habits, so bugs that only show there reach live sales;
  - a mistake in money, OS or SI numbers is found late, often at audit or by a customer;
  - Claude's sheet access is read-only, or bypasses the app's checks if given write access;
  - nobody on site learns how the feature should behave, so they can't spot when it breaks.
  The warning comes with the shortest real test the owner can do.
