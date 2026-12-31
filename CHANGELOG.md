# Changelog

## V77.47: the new financial year
- Pulse moves to the new financial year by itself on 1 April, every year. Until now the months ended with March 2027.
- Each NGO has a budget per year. The 2026-27 budgets stay where they are; a later year is stored next to them.
- From 1 March, Finance has a switch between the years. Reports and the Excel files follow it. All other pages show the current year.
- A new year starts without a budget. "Copy last year" fills the form; nothing is saved before Save.
- A debit note counts in the year of its month: in April a March bill still goes to the old year and is checked against that budget. Unpaid notes of the old year stay in the waiting list.
- Debit note numbers can start again in a new year. The same number twice in one year is still refused.
- Fixed: the first budget entered for an NGO that had none is now saved.
- April OKRs can be added from 1 March. A budget workbook of another year is not read into the year on screen.

## V77.46: OKRs keep both people's changes, and go into the right month
- Two people can change the same key result or NGO action at the same time: both changes are kept. If both changed the same thing, Pulse shows the two and asks.
- A sheet that does not say the month: Pulse asks "Which month are these OKRs for?" before anything is saved. The month is no longer filled in beforehand.
- Linked sheets: a Month column is used (2026-12, Dec 2026, December or a date). Without any month, Refresh asks again in a new month, or when most dates are in another month.

## V77.45 — 2026-12-25

- Fixed: NGO key results and action items changed with a weak or missing connection could go back to the old value when someone else changed something in the same moments. Changes made here now stay until they are saved, and the other person's change comes in as well.
- Added: changes that are not saved online yet are kept on this phone, also when Pulse is closed or was opened without internet. At the next opening online they are saved by themselves, on top of what others have saved meanwhile. If someone else changed or removed the same item, or if it is not clear whether the change had arrived, Pulse shows both versions and asks: keep what is saved, or save mine. "Later" is possible; a line at the top reminds you.
- The kept changes belong to the person who made them. Someone else who signs in on the same phone does not see or send them. They are removed once saved or when you drop them. Logins are never part of them. Diary hours keep their own "Put back" box.
- Added: when a save takes longer than 5 seconds, a line at the top says "Not saved online yet. Your changes are kept on this phone." Pulse no longer reloads itself for a new version while something is still waiting to be saved.
- Changed: a new version of Pulse also waits while a window is open or a field holds typed text, also with the keyboard closed, and while a partner's change is on its way. Pulse then shows "New version of Pulse is ready" instead of opening afresh.
- Fixed: Accept on a flagged email. Once the debit note is saved, the email leaves the list and its file is queued to be moved to the NGO's folder, as the screen says.
- Fixed: the Bills tile on Today shows the number of bills on this phone as soon as Pulse opens, not only after the Bills page was opened.
- Fixed: Edit Debit Note saves only what you changed in the form. If someone else marked the note as paid while your form was open, it stays paid.
- Fixed: an amount corrected in the email review stays corrected. With more than one scroll line it went back to the old amount at the next edit; a line "Review correction" now holds the difference.
- Added: a changed debit note amount is written in the note's history (old and new amount).
- Added: when two people log the same debit note number for one NGO in the same moment, Pulse says so.
- Fixed: a yearly budget spread over 12 months adds up to exactly the amount typed (10,00,000 became 9,99,996).
- Fixed: a budget sheet with fewer than 12 months asks before it replaces the plan, and names the missing months.
- Changed: when an NGO already has a budget plan, Set Budget Plan starts with "Keep the existing monthly shape". It started with "Spread evenly", so opening and saving made every month the same. Saving without a change now leaves the plan as it is.
- Fixed: the question "This exceeds the approved budget" no longer counts debit notes that are still waiting for an OK, the same as the budget figures on the other pages.
- Fixed: an NGO whose budget has the old category name "Admin-Other" keeps that amount under Other after anyone saves a budget. It disappeared until Pulse was opened again.
- No data or rules changes.

## V77.44 — 2026-12-24

- Fixed: Upload Excel on an NGO's OKR / MBO tab added every row again each time, so the same sheet uploaded twice gave duplicates. It now opens the Add OKRs window: new, changed and same rows are shown first, and nothing is removed unless you tick the box.
- Fixed: in Add OKRs, an NGO file or pasted rows with a Month column (2026-12) put every row in the month picked in the window. Each row now goes to its own month, a Type column saying Other is kept, and Excel dates in such sheets are read as dates. Linked sheets work as before.
- No data or rules changes.

## V77.43 — 2026-12-24

- Fixed: Upload MBO (Team MBO page) deleted everything saved for the month before adding the sheet, so status, comments and rows that were only in Pulse were lost. It now opens the same window as Add OKRs: it shows what is new, changed and the same, keeps items ticked Done, and removes a row only if you tick the box.
- Removed: the old upload code that replaced a whole month.
- No data or rules changes.

## V77.42 — 2026-12-11

- Changed: the diary can be filled for any past day, not only yesterday. On the Diary page, tap the date to pick a day (or use the arrows); every past day shows the slot editor. The Diary pop-up always has a link: "Fill yesterday" when yesterday has gaps, otherwise "Past days".
- No data or rules changes.

## V77.41 — 2026-12-10

- Added: fill yesterday's diary. The Diary pop-up shows a "Fill yesterday" link when yesterday has empty slots (not on Sundays). It opens yesterday's Diary page, where you pick a slot and Save; the entry goes into yesterday, not today. Only today and yesterday can be filled.
- No data or rules changes.

## V77.40 — 2026-12-06

- Fixed: the phone Back button kept you inside Pulse. Every tab tap was saved as a Back step. Now Back from any tab goes to Today, Back from Today leaves Pulse, Back from a page inside a tab goes up one level, and an open window is closed first. A window closed with its own X no longer leaves an extra Back step.
- No data or rules changes.

## V77.39 — 2026-12-06

- Added: Pulse updates by itself. When you come back to it (and every 15 minutes) it reads version.txt; if a newer version is out it reloads, or shows "New version of Pulse is ready · Update" if you are typing or a window is open. It reloads at most once per version.
- Changed: the service worker always asks the server for the page (no 10-minute browser cache), so a new release shows the next time Pulse opens.
- Release step: write the new version into version.txt.
- No data or rules changes.

## V77.38 — 2026-12-06

- Changed: Today's Diary, OKRs and Bills tiles sit in one card with even spacing, matching icons and a round + button. OKRs shows the team's key results when you have none of your own; Bills shows "0 Bills" instead of "0 Add bill".
- Changed: app icon. The purple Pulse mark is larger in all icon sizes.
- No data or rules changes.

## V77.37 — 2026-12-06

- Changed: Today no longer shows the row of NGO logos (the NGOs tab has them).
- Changed: the Program Manager's follow-up link on Today now reads "Needs attention · N people".
- No data or rules changes.

## V77.36 — 2026-12-06

- Changed: five tabs for everyone: Today, NGOs, OKRs, Finance, Me. Each person sees only their own NGOs.
- Changed: NGOs tab is a logo grid (4 per row) with a red late count, and filters All / Needs you / Over budget / Passive.
- Changed: Today tiles are Diary, My OKRs and Bills. Finance tab starts with My bills and Debit notes from email. Add OKRs button on the OKRs tab.
- Changed: Me is grouped (My day, Team follow-up, OKR sheets, Settings, People and logins, More tools) with plainer descriptions.
- Fixed: the phone Back button no longer closes Pulse. It closes an open window first, then goes back one page.
- No data or rules changes.

## V77.35 — 2026-12-06

- Added: Me > Bills (team only). Take a photo of a bill; Pulse finds the paper, straightens it (including fold zig-zag) and makes a clean black-and-white scan. Fix edges, Turn and Keep colour if needed.
- Added: Pulse reads the amount and date from the bill on the phone (Tesseract.js, self-hosted in ocr/). Suggestion only, shown as "Please check"; impossible or future dates are not used.
- Added: expenses without a bill (Gpay, cash). They go on the claim form only.
- Added: Print on A4. Tick bills and print several on one page (2, 3 or 4 per row), arranged By date or Fewest pages, with an optional Reimbursement Claim Form page in the office layout. Serial numbers run by date.
- Bills and photos stay on the phone that took them (IndexedDB). Nothing is saved to the shared database and no rules change.
- Added: tests for straightening, page layout, arranging and reading.

## V77.32 — 2026-12-05

- Changed: the "Money" tab on each NGO page is now called "Finance". Label only; no data changes.

## V77.31 — 2026-12-04

- Added: Me > Who reports to whom (Program Manager only). Pick each person's manager; the manager can see that person's diary, OKRs and NGOs but not change them. Only the manager field changes; logins and passwords are not touched. Loops are refused and a failed save is undone.
- Added: test for the above.

## V77.30 — 2026-12-03

- Fixed: skipping a Home card brought the same card straight back when it was the only one due. A skipped card now goes behind the rest, including this week's and later cards.
- Added: test for skipping.

## V77.29 — 2026-12-03

- Changed: the four diary slots start today, 3 Dec 2026, instead of 4 Dec. Entries already saved today stay saved; a 1–3 entry shows in the hourly sheet.

## V77.28 — 2026-12-03

- Changed: from 4 Dec 2026 the diary has four slots, 9–11, 11–1, 2–4 and 4–6 (lunch 1–2). Earlier days keep their five slots; nothing saved is changed.
- Added: test for the new slots.

## V77.27 — 2026-12-01

- Fixed: a nearly full day in the hourly sheet showed as empty, and the next diary save erased it. Such days are read and kept in full.
- Fixed: the diary says Saved only when the server has the entry. Entries not online stay on the device and are offered back on Home (Put back).
- Fixed: Pulse left open past midnight no longer saves today's entry under yesterday.
- Fixed: two devices on the same day are merged hour by hour, in one record.
- Added: unsaved diary text survives a reload. Tests for all of the above.

## V77.26 — 2026-12-01

- Changed: Home, OKRs, NGO pages, NGO logins, Team MBO and the 9 am reminder show this month only. Earlier months are hidden, not changed; Me > Past months (Show past months for NGO logins) shows them until Pulse is reopened.
- Changed: a month with no key results says so instead of opening an earlier month.
- Fixed: the opening picture is not used across versions or months.

## V77.25 — 2026-12-01

- Added: Fix in the diary suggests tidier text (capitals, spaces, punctuation, common misspellings). It runs on the phone, changes nothing until Use, and saves nothing until Save.

## V77.24 — 2026-12-01

- Changed: Home, the bell, the 9 am reminder and follow-ups show this month (its OKRs, or anything due in it or later). Older open items are kept under "from before"; nothing is deleted or changed.
- Added: "without December" lists people and active NGOs with no OKRs for the month. Weekly summary counts items open from earlier months.
- Fixed: a red 0 showed on the bell when nothing was due.

## V77.23 — 2026-11-30

- Added: linked OKR sheets refresh by themselves when Home opens, at most every 3 hours per phone, with See and Undo. Never removes a row or undoes a Done, and does not bring back rows deleted in Pulse.
- Added: Needs attention (PM) and Weekly summary, with ready-written WhatsApp messages.
- Added: push/reminder-trigger.gs starts the 9 am reminder on time; the GitHub schedule skips a day already sent.
- Changed: a still picture of the last Home shows while Pulse loads; on a slow network the saved page opens after 2.5 seconds.

## V77.22 — 2026-11-30

- Added: one Refresh button on Home fetches and saves every linked OKR sheet, then shows what changed, with Undo. It never removes a row and never undoes a Done.
- Changed: Me > Refresh from Drive is now Me > Linked sheets.
- Fixed (V77.21, released here): a pasted sheet link is kept on the phone until saved; Drive links and /u/0/ links are remembered; changing the person keeps the link.

## V77.20 — 2026-11-30

- Added: Me > Refresh from Drive. Pulse remembers each OKR sheet's link (tracker/meta/okrLinks) and shows what is new and changed before saving.
- Changed: Add OKRs merges instead of replacing the month. Items Done in Pulse stay Done; rows missing from the sheet are removed only if asked.
- Added: leads' own OKRs and action items on the Program Manager's Home cards, lead filter and bell. The 9 am reminder is unchanged.
- Fixed: changing the month in Add OKRs after a sheet was read now works.
- Tests: drive-merge. No database rule change.

## V77.19 — 2026-11-30

- Changed: smaller, lighter text on the Home cards and even spacing across the Home screen. NGO logos sit in their own box. Styling only.

## V77.18 — 2026-11-30

- Fixed: removed Accounts, Finance and Programme logins came back, because the app re-added them every time it opened.

## V77.17 — 2026-11-30

- Added: the Program Manager types the password when resetting a login or adding a person. At least 8 characters; very easy ones are refused. "Make one for me" still gives a random one.
- Fixed: on Me > Reset a password, the confirm box and the new password opened behind the list.

## V77.16 — 2026-11-29

### Changed
- Faster opening: the data downloads once instead of twice (live listeners attach before the first load; the empty-database check runs alongside it). The Excel library (860 KB) loads in the background after the app is up instead of before it.
- Swipe Home cards show the NGO logo and full name at the top, with the type and how late it is underneath.
- The date moved out of the dark card to make room; the card is slightly more compact.

### Added
- Filter chip in the dark card. Top choice "My OKRs" (own key results + action items). PM: then all leads or one lead. A lead: then all NGOs or one NGO. Remembered on the phone.
- NGO row under the tiles: 4 logos (most late first) + "more", no scrolling. Tap opens the NGO.

## V77.15 — 2026-11-29

### Changed
- The Program Manager now gets the swipe Home too (same cards as the leads).
- The PM's second tile is Budget: share of budget used and debit notes waiting to pay. It opens Budget & debit notes.
- Home tiles are a little more compact so every Home fits one phone screen.

## V77.14 — 2026-11-29

### Added
- Change password for every login (Me > Change password; Password tab for NGO logins): current password once, new password twice.
- Sign-in screen: "Forgot password?" opens a box with a button that sends the Program Manager a WhatsApp message with the username filled in.
- PM: Me > Reset a password. Search a person, tap, and the new password shows with Send (WhatsApp, with the app link) and Copy. Uses the same reset as Admin.
- Add OKRs panel (Me > Add OKRs, and the Upload buttons on the OKR and NGO pages): pick whose OKRs, then paste a Google Sheet link, choose an Excel file, or copy-paste rows from Excel or Sheets. If the sheet has no month heading, the month picked in the panel is used. Preview first; nothing is saved until Add to Pulse.

### Changed
- Security policy allows reading shared Google Sheets (docs.google.com, googleusercontent.com, drive.google.com).

## V77.13 — 2026-11-29

### Changed
- New Home for partnership leads (APL and Programme): one screen, no scrolling. A dark card says how many things need you now, with tappable counts for overdue, today and this week. Below it is a stack of task cards, one at a time: swipe right (or the green button) to mark done, with Undo; swipe left (or the clock) to skip for now, which saves nothing; tap a card for its details; the list button shows everything.
- Below the card: a Diary tile (your 5 slots; tap to speak or type in a sheet), a Your NGOs tile (how many have late items; tap for the list) and a + button to add an action.
- When reminders are off on a phone, Home shows one slim "Turn on" line instead of the large card.
- PM Home is unchanged.

### Fixed
- write-guards test: lists the diary save as a write to the user's own record, like the Daily sheet.

## V77.12 — 2026-11-29

### Added
- Quick diary. Team members (leads, programme staff, PM) get a Diary card at the top of Today with five 2-hour slots: 9–11, 11–1, 1–3, 3–5, 5–7. Speak (mic, English / Hindi / Gujarati) or type, tap a tag (their NGOs, Meeting, Field visit, Calls, Desk work), and Save. Missed slots show in red and can be filled later.
- Diary page (Me → Diary, or Team diary on the card): one day at a time, every person the user may see, slot by slot, with past days.
- Entries are saved in the existing Daily sheet records, so the Daily sheet and who-sees-what stay the same. No database rule change.

## V77.11 — 2026-11-15

### Changed
- Key results look different from their objective. Inside an open objective, the key results sit further in and are joined to the objective's circle by a soft curved line, so it is clear which objective they belong to.

## V77.10 — 2026-11-15

### Changed
- Phone bars: the top and bottom phone bars now match the light app background instead of purple (dark while the hello splash shows). Installed apps may take a few days to pick up the new colour.
- The soft colour wash at the top of each page now runs behind the top bar too, so there is no hard line above the page title. The Key results / Action items strip no longer shows a grey box until you scroll.
- Long objectives and key results: the main sentence comes first, and progress numbers after it (for example "415/500 farmer adoptions") show as small chips below. A closed objective shows at most 2 lines; tap to open shows it all. Text without numbers shows as before.

## V77.9 — 2026-11-14

### Added
- Partner logos. Every NGO tile (NGO cards, Overview, NGO page) shows the NGO's logo when it has one, and the coloured initials otherwise.
- The PM and an NGO's partnership lead tap the tile on the NGO page to set the logo: pick from the 25 logos on the partnerships slide (logos whose name matches the NGO are suggested first), upload their own image (shrunk to 128 px), or remove it.
- The 25 slide logos ship as small files in `logos/` (about 4 KB each). Only those files or a small uploaded image are ever shown.

## V77.8 — 2026-11-14

### Changed
- The "9 am reminder" card on Home now shows for the PM and partnership leads until their phone is signed up: when they have never been asked, when notifications are blocked, and when notifications are allowed but the phone isn't registered yet. It sits at the top of Home.
- When notifications are blocked, Pulse shows step-by-step instructions for that kind of phone (installed app on Android, Chrome on Android, iPhone, computer) and a "Check again" button, on Home and under the bell.
- Closing the card hides it for 7 days instead of for good.

## V77.7 — 2026-11-14

### Changed
- PM Overview: the "Slow" badge now flags only NGOs that have used less than half the budget expected by now and are more than 5 points behind the program as a whole. Before, it flagged every NGO below the expected pace.
- Flagged NGOs (Over, then Slow) are listed first in "Budget used by NGO", so the top 5 never hides them.

## V77.6 — 2026-11-14

### Changed
- NGO cards (Home and the NGOs tab) show only open items and budget used. Key-result counts and pending debit notes are on the NGO page.
- Rows on Home and the Overview no longer end with a small key-result/action icon.
- PM Overview: "Budget used by NGO" shows the top 5, with "Show more" for the rest.
- NGO Money tab: the latest 6 debit notes, with "Show more" for the rest.

### Fixed
- The full NGO record no longer squeezes the Milestones panel into a narrow column on phones.

## V77.5 — 2026-11-14

### Added
- Partnership leads can upload their own OKR / MBO sheet from the OKRs page (the PM can still upload for anyone).
- Leads can upload an NGO's OKR sheet from that NGO's OKR tab. Key results for the months in the file replace that NGO's key results for those months; action rows are left out.
- A + button on a lead's Home screen adds an action item for an NGO: pick the NGO, write the item, deadline set to 7 days from today (can be changed). When Home is already filtered to one NGO, that NGO is used.

## V77.4 — 2026-11-09
### Added
- Upload on the OKRs page (Program Manager): pick whose OKRs (yourself
  included), choose the MBO / OKR spreadsheet, check the preview, then
  Import. Nothing is saved before Import. After importing, the page opens
  on that person and month.
### Changed
- The OKRs page picks the person and the month from two compact pickers
  instead of rows of buttons; the "Tap an objective…" hint is gone.
- Objective and key-result text is a little smaller and lighter.
### Fixed
- A spreadsheet whose sheet isn't named MBO/OKR (for example "Sheet1") is
  now read when it is laid out like an MBO, instead of being skipped.
- Offline cache bumped to pulse-v77-5.

## V77.3 — 2026-11-09
### Changed
- On phones the bottom bar now sits flush on the bottom edge (solid white,
  no floating gap), and the page uses the full screen including the area
  behind the iPhone home bar.
### Fixed
- Icon files have new names (pulse-192.png, pulse-512.png,
  pulse-maskable-512.png, pulse-apple-touch.png) so phones and browsers
  can't reuse a cached copy of the old logo. The old files stay in place
  for anything that still points at them.
- Offline cache bumped to pulse-v77-4.

## V77.2 — 2026-11-09
### Added
- "Install Pulse" card at the top of Today/Overview, and an Install row on
  Me, wherever the app can be installed. On Android and desktop it opens the
  browser's install box; on iPhone it shows the Share → Add to Home Screen
  steps. The card can be dismissed and hides once Pulse is installed.
### Fixed
- The welcome greeting no longer cuts off the top of Gujarati letters
  (the sign on તે in નમસ્તે); the Gujarati word also sits slightly lower.
- Offline cache bumped to pulse-v77-3.

## V77.1 — 2026-11-09
### Changed
- The menu's third item is now OKRs (key results and action items) instead
  of Add. Menu: Today/Overview · NGOs · OKRs · Me.
- The Overview no longer shows the "KRs done" card.
- Offline cache bumped to pulse-v77-2.
### Removed
- The Add menu. Debit notes and NGO actions are added from the NGO's page.

## V77 — 2026-11-09
### Added
- Program Manager Overview: budget used this year (with the expected pace),
  NGOs active/passive, debit notes pending (count and amount), KRs done,
  overdue items, budget used by each NGO, and a summary for each
  Partnership Lead.
- An Add button (the round "+" on phones) for a debit note, an NGO action,
  your own OKR action or the daily log.
### Changed
- One way to every page. The menu is now Today (Overview for the PM) ·
  NGOs · Add · Me. The 11-page "Workspace" list is gone; the PM's older
  tools are under Me → Programme tools.
- Partnership Leads see their NGOs at the bottom of Today instead of
  duplicate shortcuts.
- Offline cache bumped to pulse-v77-1.

## V76.1 — 2026-11-08
### Changed
- The sign-in card no longer shows the "NGO OKRs, my OKRs, budgets and
  debit notes" line.
### Fixed
- The security policy now lets the database's fallback connection (used on
  networks that block WebSockets) open its hidden frame.
- Offline cache bumped to pulse-v76-2.

## V76 — 2026-11-08
### Changed
- The app is renamed **Pulse** (it was Sahkar), with the new Pulse logo on
  the sign-in screen, sidebar, intro splash, home-screen icons and browser
  tab. The demo, reminders and downloaded login list use the new name too.
- New home-screen icons, including a padded version for Android's round
  icons and an iPhone home-screen icon.
- Nothing changes for sign-in, data or settings: the address stays the same
  and internal names are kept, so every device keeps its session.
- Offline cache renamed to pulse-v76-1.

## V75.6 — 2026-11-08
### Security
- The page now has a Content-Security-Policy. Scripts may only come from
  this site, cdnjs, gstatic, jsdelivr and the Firebase database; network
  calls only go to Firebase and Google APIs; plugins are blocked and the
  page's base address can't be changed. Inline handlers are still allowed
  for now (the app has about 180 of them).
- Every outside script (SheetJS, the four Firebase files, the styled Excel
  library) carries an integrity hash. If a CDN ever serves a changed file,
  the browser refuses to run it.
- The offline cache keeps only successful answers, so an error page can no
  longer replace the app when offline, and only page loads fall back to the
  cached app.
- Tapping a reminder only ever opens a page of this site.
- The demo keeps its own browser storage, so trying the demo can no longer
  change the live app's cache, session or weekly-backup date on the same
  device. The demo no longer contains the Firebase settings.
### Changed
- Offline cache bumped to sahkar-v75-7.

## V75.5 — 2026-11-08
### Fixed (data safety)
- Two people saving at the same time no longer wipe each other out. A save
  now merges with what is on the server: different rows, and different
  fields of the same row, are both kept. If the same field was changed, the
  later save wins. If a list can't be merged safely, nothing is overwritten:
  the app shows "Someone else changed this at the same time" and loads the
  server copy.
- Edits made while offline are merged on reconnect instead of replacing
  changes others made in the meantime. Rows added by the email-capture
  script are kept.
- First-time setup only fills a completely empty database. A missing
  settings entry can no longer reset the tracker, and an empty database
  can now be set up (before, setup failed and the app went offline).
- Restore from backup now checks the file first (right shape, every row
  has a unique id, a PM user exists), shows record counts now vs in the
  backup, warns in red when the backup has far fewer records, and
  downloads a copy of the current data before replacing it.
### Changed
- Offline cache bumped to sahkar-v75-6.

## V75.4 — 2026-11-08
### Changed
- Saving now sends only the lists your role is allowed to change: only the
  PM sends the user list, and a Viewer sends only their own OKR ticks and
  daily logs. Nothing changes for what anyone can do in the app.
- This prepares for the per-role database rules (next step): once those
  are live, a save never includes a list the rules would refuse, so no
  one's saves start failing.
- Offline cache bumped to sahkar-v75-5.

## V75.3 — 2026-11-08
### Fixed (security)
- The PM's login actions (remove, reset password, set up, change role or
  username, NGO logins) now decide which accounts to change from the
  PM-only roles/ and logins/ in the database, not from the user list that
  any team login can edit. A tampered user record can no longer keep a
  removed login alive, remove someone else's access, give itself a higher
  role on reset, point an NGO login at another NGO, or take over another
  person's username.
- Restoring a backup now matches every user's login to the live accounts,
  so an old backup can't bring back a retired password.
- A device signs out as soon as its login is removed or its role changes,
  with a message saying why.
- Your own role always comes from the database. A changed user-list entry
  can no longer sign the PM out.
- In the downloaded "Sahkar logins" CSV, a name that starts with = + - or @
  is kept as plain text, not run as a spreadsheet formula.
### Changed
- Offline cache bumped to sahkar-v75-4.

## V75.2.1 — 2026-11-08 (reminder job only; the app is unchanged)
### Fixed (security)
- The 9 am reminder job installs firebase-admin from a committed lockfile
  (push/package-lock.json: exact versions and checksums for all 167
  packages) with `npm ci --ignore-scripts`. A newly published bad version
  of any package can no longer slip in on its own.
- GitHub Actions are pinned to exact commits, and checkout no longer keeps
  its GitHub token on disk.
### Removed
- A debug step that re-read the push list and put a live access token in
  a web address. The public log now shows counts only.

## V75.2 — 2026-11-08
### Fixed (security)
- Saved text can no longer run as code. A name, note or ID with an
  apostrophe or code in it used to be able to break out of a button's
  click action. Every value inside a click action now goes through a new
  jsArg() helper (193 places).
- Links saved in the app (Drive links on debit notes, documents, OKRs)
  open only if they start with http:// or https://. Anything else, such as
  a javascript: link, becomes a dead link (10 places, new safeHref()).
- Date and month formatters now show non-date text as plain text.
- NGO short name in the "Mark … as …" prompt and the partnership tag are
  now escaped.
### Changed
- Offline cache bumped to sahkar-v75-3 so phones pick up the fix.

## V75.1 — 2026-11-08
### Removed
- An old, unused offline seed of real partner OKR rows (with Drive links)
  is gone from index.html and demo.html. These files are public, and the
  data was never shown: real OKRs live only in the database. Nothing in
  the app changes for users.

## V75 — 2026-11-04
### Changed
- New look. Colour now means something: red for overdue, amber for today,
  blue for this week, green for done.
- Home opens with a "day bar" that shows overdue, today, this week and done
  today in one line, in place of number boxes.
- Each Home group (Overdue, Today, This week, Done today) is a soft card
  with its own icon and count.
- Every NGO has its own colour dot, so lines are easy to scan. Key results
  and actions are marked with a small icon.
- Ticking: the circle pops green, the line strikes through, and it slides
  into Done today. The tick ring is tinted by how urgent the item is.
- Objectives show a progress ring, which turns green when all their key
  results are done.
- Floating bottom bar, rounder sheets, pill month chips, deeper cards.
- Pages animate in once when opened and don't flicker when you tick.

## V74.8 — 2026-11-04
### Changed
- Tap anywhere on a key result or action line to tick it, like Google Keep.
  No extra screen opens. A small › at the end of the line opens the status
  and note.
- Objectives on My OKRs and the NGO page fold. Tap an objective to show its
  key results, then tick them in place. A fully done objective shows a green
  tick.

## V74.7 — 2026-11-04
### Fixed
- 9 am reminder sign-up now saves and checks the phone's record with a direct
  HTTPS request to the database. The database library could show the record
  as saved from its local copy while the server never got it.

## V74.6 — 2026-11-04
### Fixed
- 9 am reminder sign-up reads its record back from the server before showing
  ON; the bell panel shows a live server check of registered phones.

## V74.5 — 2026-11-04
### Changed
- Bell panel says plainly whether 9 am reminders are ON or NOT set up on this
  phone, with the reason; shows the app version at the bottom.

## V74.4 — 2026-11-04
### Fixed
- Phone sign-up for the 9 am reminder now reports why it failed. The bell
  panel shows the reason and a "Turn on 9 am" button to retry.
- Removed duplicate copies of a few functions left by the build script
  (they were identical, so behaviour did not change).
- Reminder job: loads the app helpers it needs inside its sandbox.

## V74.3 — 2026-11-04
### Added
- 9 am deadline reminder on phones, even when Sahkar is closed. "Turn on"
  registers the phone with Firebase Cloud Messaging (token under
  push/{auth uid}); a GitHub Actions job (.github/workflows/daily-reminders.yml,
  push/send-daily.js) works out each person's deadlines with the app's own
  functions and sends one notification: e.g. "3 overdue · 2 due today".
- Service worker shows the push and sets the app-icon badge.
- Database rule for push/{uid}: only that team login can write its tokens.

### Changed
- The on-open reminder no longer fires when the 9 am push is set up.

## V74.2 — 2026-11-04
### Added
- Home: "Done today" list. Items you tick stay visible there, ticked and
  struck through; tick again to reopen.
- Home: a filter to show one NGO's items (every open action and key result,
  including later and undated ones) or only your own OKRs and actions.

### Changed
- Demo: Partnership Lead and Associate Partnership Lead are one role; no
  reporting line between demo users.

## V74.1 — 2026-11-04
Simpler screens, one-tap ticks.

### Changed
- Home is a plain checklist: Overdue, Today, This week. Tick the circle on a
  line to mark it done; Undo appears for a few seconds. The purple deadline
  box and the sideways "Up next" cards are gone.
- Ticking works on the line everywhere: NGO actions, NGO key results, my key
  results and my action items. Tapping the text still opens details and notes.
- NGO cards are now simple rows; Money shows one summary and the debit note
  stages as a list.
- Flatter look: no card shadows, month and person chips wrap instead of
  scrolling sideways. No page scrolls sideways on a phone.

### Added
- demo.html: the app with made-up data and a role switcher; nothing is saved.

## V74 — 2026-11-03
A new interface built around the three jobs a team member does in Sahkar:
their NGOs' OKRs and action items, their own OKRs and action items, and each
NGO's budget and debit notes.

### Added
- **Home**: greeting, a deadline panel (overdue, due today, this week, later)
  across personal OKRs, NGO action items and NGO key results, "Up next" cards
  with a one-tap Done, and summary cards for the three jobs.
- **Notifications**: a bell with the count of overdue + due-today items and a
  panel listing every dated item by urgency. Optional daily phone/desktop
  reminder (browser notifications) and an app-icon badge; tapping the
  reminder opens Sahkar.
- **My NGOs**: searchable cards with KRs done, open/late actions, budget used
  and pending debit notes; the team's NGOs listed separately.
- **NGO page** with OKRs (by month, grouped by objective, plus milestones),
  Actions (tick off, add) and Money (budget vs spend by category, debit notes).
- **My OKRs**: personal key results and action items by month; set status and
  add a note on your own rows; add your own action items; managers can view
  each team member (read-only).
- **Budget & debit notes**: portfolio budget used, debit notes by stage,
  per-NGO list.
- **More**: account, reminders and every older module.
- Phone layout with a bottom tab bar, bottom sheets and an app bar whose title
  appears as you scroll; sidebar on tablet and desktop.
- Design tokens (colour, spacing, radius, type, elevation, motion), one icon
  set, subtle motion that respects "reduce motion".
- `docs/SPEC.md`; `tests/v74-home.test.js` (deadline buckets, scope, ownership).

### Changed
- The older modules keep working inside the new shell with the new colours.
- A Team MBO re-import keeps action items that were added in the app.
- Test harness keeps `async` when it extracts a function.

### Not in this release
- Reminders while the app is fully closed (needs a push server on the
  Firebase Blaze plan). Dark mode.

## V73 — 2026-11-03
Firebase sign-in, per-NGO data, locked database rules.

## V72 — 2026-11-03
NGO logins with a phone-first OKR and task view.
