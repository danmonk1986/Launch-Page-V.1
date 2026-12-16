# LaunchPage V.1 — AI Design Log (checkpoint)

Saved Oct 16, 2026, 12:40 AM, before switching to the DM Planner chat.
Live app: https://launch-page-v-1.danmonk1986.workers.dev · Repo: danmonk1986/Launch-Page-V.1

## Where we are

| Piece | Status |
|---|---|
| L1 Look (synthwave, neon palette, rocket favicon) | ✅ built and tested |
| L2 Routines (MWD Days/Nights, HQ, timeline) | ✅ built and tested |
| L3 Launchers + timed launches | ✅ built and tested |
| Week calendar strip (LaunchPage events) | ✅ built |
| Google Calendar two-way sync | ✅ built (Oct 16, 1 AM), switches on once VITE_GOOGLE_CLIENT_ID is set |
| L4 Tasks (own tab + Due today / 3 key tasks on the Launch Page) | ▶ stage 1–2 built Oct 16, 2:40 AM; Add to calendar / Invite / Create launch next |
| Link timed launches · calendar · to-dos | after To-Do |
| Routine rules, L6 Journal, 26 Days page | later |

## Built on Oct 15 (evening session)

- Each routine has its own launcher tiles; changing one routine doesn't touch another. MWD Days and Nights share a set.
- The original 8 tiles are suggestions in the Name field (Add and Edit); picking one fills link, note and colour.
- Edit form has a Position picker to move a tile.
- Toolbar is icons: pencil (edit), + (add), rocket (launch all), 36px.
- Timed launches: tabs (Active / Complete / Tomorrow / All) sit beside the title as small text with a purple underline; + icon adds one.
- Each timed launch has its own Alarm and Notification switches (alarm tested on both start and end, rings in the open tab).
- Time allotted can go down to 1 minute.
- Complete tab: X clears a row from today's list (the launch is kept).
- Save buttons just say Save.
- Brand settings: four theme colours (Teal, Purple, Green, Pink). Teal and Purple run the app; all four are launcher colours.
- Duplicate routines (from two devices seeding at once) are removed on load; missing tiles move onto the kept one.
- Sync fix: a change that fails to reach Supabase is kept on the device and retried on the next load, so a reload can't wipe it.

## Supabase scripts (run in order in SQL Editor; 4–7 not confirmed run yet)

1. `0001_foundation.sql` ✅
2. `0002_routines.sql` ✅
3. `0003_launchers_events.sql` ✅
4. `0004_launch_moves.sql`
5. `0005_launch_alerts.sql` (alarm/notification per launch)
6. `0006_launcher_pink.sql` (fourth tile colour)
7. `0007_tile_colours.sql` (Green and Pink sync from Brand settings)
8. `0008_projects_tasks.sql` (areas, projects and tasks) ✅ Oct 16
9. `0009_task_steps.sql` (steps under tasks)

## Google Calendar sync (built Oct 16)

- Connect Google / Reconnect Google button on the week panel; Google events show with a pink edge and their time.
- New events: Save to LaunchPage or Google Calendar. Google events: rename, move all-day dates, delete, Open in Google Calendar. Timed events keep their times (change those in Google).
- Refreshes when the tab gets focus and every 5 minutes.

### Plan

- The app talks to Google straight from the browser with Google's sign-in (token lasts an hour, renews quietly). No server code, no cost, no secret key in the app; only a public Client ID.
- Read: Google events show in the week strip beside LaunchPage events.
- Write: adding or editing an event can also save it to Google ("Also add to Google Calendar").
- Limit: syncs while LaunchPage is open. Background sync (server function) is later.

Dan's setup (10–15 min):
1. console.cloud.google.com → new project `LaunchPage`.
2. APIs & Services → Library → Google Calendar API → Enable.
3. OAuth consent screen → External, app name LaunchPage, leave in Testing, add danmonk1986@gmail.com as a Test user.
4. Credentials → OAuth client ID → Web application. Authorized JavaScript origins: `http://localhost:5173` and `https://launch-page-v-1.danmonk1986.workers.dev`.
5. Copy the Client ID (ends in `.apps.googleusercontent.com`).
6. Cloudflare build variable `VITE_GOOGLE_CLIENT_ID` = that value, then send it to Claude.

## Backlog

- To-Do list with Send to calendar / Invite people / Create launcher; checking off a launch ticks the to-do and logs Productivity in 26 Days.
- Browser extension to open a new window with all tabs.
- Domain: transfer l4unchp4ge.com from Wix to Porkbun, nameservers to Cloudflare, then app.l4unchp4ge.com.
- Custom email sender for Supabase sign-in links.
- Launcher archive.

## L4 Tasks (Oct 16)

- Tasks tab: sections like the Launch Sheet: Due today · 3 key tasks · In progress · Appointments · Within 30 days · On deck (+30) · Pending · Monthly recurring · Annual recurring · Done.
- Due today is automatic: date required today or earlier, or a recurring task whose day is today. 3 key tasks = status THREE.
- ✓ checks off (strike-through like timed launches), ✗ moves to tomorrow; on a done task ✗ clears it from Done.
- Areas: NORTH STAR (was THEME), DANMONK26, HEALTH+WELLNESS, FNTSY LVNG › Travel+Adventure, STARDVST APP SHOP › StreamVU / LaunchPage / Zaptor, STARDVST BRAND SHOP (clients), STARDVST MWD, STARDVST LTD (grey). Each has a neon colour and links to a Google calendar (auto-linked by name).
- Launch Page shows Due today and 3 key tasks only.

## Launch Page housekeeping (Oct 16, 2:50–3:10 AM)

- Header: tabs under the logo; right side has the ⚙ settings gear + compact routine picker (40px) above the date and time at their original size. The page date line and shift line are gone.
- Routine panel: list keeps its order from wake-up; a standalone glowing "now" card sits on top.
- Week: compact ivory Google boxes with a pastel-neon calendar edge; monthly themes (CONSISTENCY, AUDACITY) line up along the bottom row; holiday calendars hidden.
- Launcher tiles: fixed 196 × 62px, reflow instead of stretching; name 14 / note 20 characters with a counter.

## Next session

1. Run `0008_projects_tasks.sql`.
2. Dan's notes on the Tasks page.
3. Task actions: Add to calendar · Invite people · Create launch. Then calendar Add uses the project picker.
4. Optional: paste-in import of Launch Sheet task rows.

## Tasks round 2 (Oct 16, 3:30–4:10 AM)

- Pills: ALL · DUE TODAY · 3 KEY TASKS · IN PROGRESS · APPOINTMENTS · ON DECK · MONTHLY · ANNUAL · PENDING · COMPLETED. Due today hides when empty.
- Monthly repeats: "on a date" (the 17th) or "on a weekday" (2nd Tuesday). Annual: month + day.
- Launch Sheet TO-DO LIST imported from a file (114 tasks; overdue redated to Oct 24). Import button on the Tasks page; the file stays out of the repo.
- ⋯ menu per row: Add to calendar (project's Google calendar) · Create launch · Add a step · Move to tomorrow · Move to… · Remove.
- Steps under tasks (+ beside the name, Steps in the form). Alternating soft-teal (#76CABA) rows instead of lines.

## Next session

1. Run `0009_task_steps.sql`.
2. Dan's notes from testing Tasks on shift.
3. Invite people (needs one more Google permission). Calendar Add uses the project picker.
4. Hard stop: Dan powers down by 6:20 AM after a max-output night.

## Polish (Oct 16, 5:10–5:45 AM)

- Tasks: Info column (link or tap-to-call phone, long names end in …), Expense column with currency (CAD default), centred columns, same-width project pills, Task keeps its width, description suggestions.
- Forms site-wide: Save · Delete · Close icons in the header. All icon buttons 36px. ⚙ menu: Brand settings · Export · Change password · Sign out. Tabs fold into a teal ⌄ when narrow.
- Recently deleted (30 days, Restore / Delete forever) — run `0010_task_trash.sql`.
- Routine card: glowing NOW pill in the Now box; every item's notes on their own line under the time. Routine menu: edit and add as icons.
- Create launch with no time: 9:30 AM (first work block).

## Next session (tonight)

1. Run `0009_task_steps.sql` and `0010_task_trash.sql` if not done.
2. Dan's notes from testing; tie it all together (launches ↔ tasks ↔ calendar).
3. Start the Planner.

## Themes + Journal (Oct 16, evening)
- Background options are now five: Synthwave, Night sky, Plain, **Navy** (solid #0b0820) and **Damascus (light)**.
- Damascus: white with a grey #989696 Damascus-steel pattern drawn in code (no images), rolling slowly upward and fading out towards the top. Beige text becomes #444242; the neons are deepened slightly so they read on white. Reduced motion stops the roll.
- Journal (L6) on the Launch Page: today's headline, theme line and an optional page, typed in place and saved automatically. Past days are listed underneath (5, then "Show all"); tap one to edit or delete it. + adds an entry for another day; one entry per day.
- Run `supabase/migrations/0011_journal.sql` to sync the Journal; until then it saves on this device.
- Backgrounds reorganised (Oct 16, 6:30 PM): Plain retired (anyone on it moves to Navy). Order: Synthwave / Starry night / Navy · Damascus / Snowy day / White. Snowy day = tiny grey snowflakes drifting down over white in two layers. All three light backgrounds share one light-tone style. Run `0012_backgrounds.sql` so the new choices sync; until then they stay on the device.
- Timed launches can open desktop apps (Oct 16, 6:40 PM): "Apps to open" picks (Claude, Slack, Spotify, Notion, Figma, Zoom, Teams, Discord, VS Code, Obsidian), plus any app link typed under Other links. App links open without an empty tab; javascript:/data:/file: links are refused. Launcher tiles accept app links too.
- Header fixed to the top (Oct 16, 9:50 PM), with a frosted background. On phones it slims down once you scroll (headline, mantra and date fold away; time, picker, gear and tabs stay). Menu is now Launch Page / Tasks / 26 Days / Budget; Summary and Planner are off the menu for now. Budget is a placeholder page.
- Launchers renamed ROCKETS (Oct 16, 10 PM). Add rocket: the Name box has a ⌄ on the right to show the list, or type to filter; the list holds the originals not on the page yet plus the desktop apps (picking one fills name, link and note). App list trimmed: Spotify and Obsidian removed.
- Timed launches (Oct 16, 10:10 PM): the "On: remind me" switch and desktop notifications are gone (saving a launch turns it on). Six alarm sounds, all made in the browser: Chime, Bell, Rocket, Arcade, Alarm clock, Marimba; tap one to hear it. Run `0013_launch_tone.sql` so the choice syncs.
- Routines (Oct 16, 10:30 PM): rituals hidden from the picker and the Launch Page (kept in the data for 26 Days). Editor: no Type choice; "Duplicate for Night Shift"; Wake Up / Bed; times optional and every step shows as its own row on the dashboard. Each step has + (add below) and ⋯: Re-sort (drag handle, or arrow keys), + Timed launch (opens Add timed launch filled in with the step and its time), + Non-negotiable (adds to the 26 Days template, kept on this device until 26 Days lands), Remove. New routines start with the non-negotiables template as their steps.
- Calendar (Oct 16, 10:45 PM): Google events are kept in LaunchPage (new gcal_events table + this browser) so This Week shows them on load without signing in to Google. The calendar button is now Sync: it signs in if the hour-long pass ran out, then reads 2 weeks back to 8 weeks ahead and replaces the kept copy for those dates (deleted/moved events drop out). Hover shows the last sync time. Disconnect moved to the ⚙ menu. Run `0014_google_events.sql`.
- Tasks (Oct 16, 11:10 PM): tighter step rows; the step form says Step; "Add a step" on a step adds to its task (no nesting). Create launch opens Add timed launch filled in (task, time or 9:30, date, link) to check first; the task links to it once saved. Tasks page buttons: + / folder / × (back to the Launch Page); Import tasks moved to the ⚙ menu. Launch Page Tasks panel hides steps; tapping a task opens it on the Tasks page (scrolled to and lit up). ALL counts outstanding tasks. Checking off a task with open steps asks: Cancel / Just the task / All done.
- Journal (Oct 16, 11:30 PM): headline on top in the mantra purple, left aligned; theme in teal with the date (MM/DD/YY) in beige; the theme carries over from the last entry. "Add check in" opens the optional text. Header shows the run of consecutive days written (skipped days don't appear; the count ends today, or yesterday while today is unwritten). Temporary "Import journal" in the ⚙ menu for the Launch Sheet journal file (delivered to Dan directly, not stored in the repo); days already written are skipped.
- Journal check-ins (Oct 16, 11:45 PM): headline brighter purple; date left, theme right-aligned in the TIMED LAUNCHES style. ADD CHECK IN adds "✓ CHECK IN #1", "#2"… each with its own short reflection and the time it was started (one per routine check-in). Stored in a new checkins column (0015); body keeps all of them as text, and older entries' text shows as check-in #1.
- Timed launches (Oct 16, 11:55 PM): Alarm is one list of sounds plus None (no on/off switch). Changing the time of a repeating launch asks: Today only (or Next one only) / Every time; a one-day change is kept in once_time. Each run is logged (launch_log: planned, +10 minutes added, launched/done/skipped, times) for 26 Days; today's row shows "(+40 → 130 min)". +10 now survives a reload. Run `0016_launch_once_time_and_log.sql`.
- Oct 17, 1 AM: Journal title opens the whole journal (every day with its check-ins; × back). Top row: headline, then mood + date on the right; theme right-aligned under it. Mood: one emoji a day (🔥 😄 🙂 😐 😕 😫), shown before the date on past days and editable in the entry sheet (0017). "N days in a row" sits on the Past days line, right-aligned. Timed launches: 🚀 Launch now beside ✓ and ×. Settings › Scrolling (per device): Card by card snaps each scroll to the next card and keeps the routine fixed beside them, following the time.

## 26 Days page (Oct 17, 1–3 AM)

Dan laid the DM26 Planner prototype over LaunchPage as a mockup and set the order. Everything below is new code in this repo; nothing from the textbook fork.

- **Layout, top to bottom:** quote + daily goal · Non-Negotiables · Rituals · Logging · Summary. The prototype's middle button row is gone: mode comes from the routine picker (HQ, or MWD Days/Nights), and Add/Shuffle/Edit live on the quote card.
- **Quote:** same size, moved left. + adds, ⇄ shuffles (per device), ✎ edits or deletes (spelling fixes). Starts empty: no sample quotes.
- **Daily goal:** title-less box beside the quote. It *is* today's journal theme: change either and both change; it carries over until changed. Text shrinks to keep the longest word on one line. A day with only a goal isn't listed as a journal entry.
- **Non-Negotiables:** restyled as a standard card. Morning / Midday / Evening run up to their check-ins (9, 1, 6; MWD Nights flips to 9 PM, 1 AM, 6 AM); the section you're in is lit teal with NOW. Wake Up and Bed follow the routine's wake/bed. Loggable ones (Productivity block, Activity 3 × 10) have a dashed box, tick only from the log, and open a pre-filled log when tapped. Activity shows this week's days (x/4 wk). A Non-Negotiable named like a ritual opens it. Edit (✎): rename, section, time (none / at a time / routine wake / routine bed), tick or log + amount, reorder, remove (archived, so past days keep their score), vice limits HQ 3 / MWD 2.
- **Bounce back strip:** last 7 routine days (teal = on baseline, purple = dip, ring = today) with what's needed today (80%), vice load vs limit, and the run.
- **Rituals:** routines of kind ritual, as teal-outlined buttons. Tap to run through the steps; Done ticks the matching Non-Negotiable. + adds; ✎ edits name and steps.
- **Logging:** six tiles. Productivity (blocks, quarter steps), Activity (minutes or steps; 100 steps ≈ 1 min), Rest (sleep hours or break minutes), Food (kcal), H2O (Glass 500 / Bottle 750, no typing), Vices (note + Light 0.5 / Medium 1 / Heavy 3, weight remembered per note). Every log has a × stepper and a note; tap an entry to edit or delete. Vices tile turns pink over the limit.
- **Summary:** 7 days / 30 days / All. On baseline %, current run (or days in a dip), vice load per day and week, bounce-back (average dip length). HQ vs MWD (+ Days/Nights rows) with teal on the better mode per column, and a plain-words takeaway once both have 3 finished days. Today so far underneath.
- **Rules kept from the prototype's lessons:** today is the routine day (4 AM–4 AM, 4 PM–4 PM on nights); no sample data; the log is the only proof for loggable items; each day keeps the mode it was lived in and a snapshot of the list.
- **Data:** five new tables in `0018_26_days.sql`. Until it runs, 26 Days saves on this device. The old on-device "Add non-negotiable" template moves into the list once.
- **Checked:** bundled locally and clicked through in a headless browser at 1440 and 390 wide (quote, goal ↔ journal theme, ticks, logs, remembered vice weight, seeded HQ/MWD days for the Summary). Not yet built with Vite/tsc here (npm blocked in this workspace).
- Oct 17, 2:40 AM: the 26 Days day now resets at the active routine's **Bed** time (MWD Nights: 9 AM; HQ: 11 PM), not 4 AM / 4 PM. It's named for the date you wake up into, so a night shift stays on one day through midnight. Routines without a bed time keep 4 AM / 4 PM. The NOW section counts from the same reset.
- Oct 17, 2:45 AM: log amounts (kcal, minutes, hours, steps) and the editor's targets and vice limits take any number; the browser was rejecting values like 700 kcal or a 22-minute break that didn't land on a step.
- Oct 17, 2:55 AM: every timed launch checked off Done logs Productivity (Dan's call: all launches, time actually spent). Blocks = time from Launch to Done, capped at planned + any +10s, in quarter blocks (90 min = 1); done without launching logs the planned time; under ~11 minutes logs nothing. The log carries the launch's name as its note and shares the launch log's id, so re-checking updates instead of doubling.
- Oct 17, 3:05 AM: × quantity now saves one line per item (2 × Bottle = two Bottle lines; Productivity stays one line in quarter blocks). Every log has a Time box, filled with now and editable; the time picked decides which routine day it lands on (an earlier time means earlier, e.g. 11 PM picked at 1 AM).

## Rituals, round 2 (Oct 17, 3:20–4 AM)

Dan's story: Rise to Shine as a timed launch. When busy he pushes it (Snooze / Skip); once settled at MWD, LAUNCH opens the ritual as a pop-out and he works through the steps in a row.

- **Timed launch → ritual:** the timed launch form has a Ritual choice. LAUNCH (reminder or 🚀) opens the ritual over any page, plus any tabs. Done ticks the ritual's Non-Negotiable and checks the launch off. Ritual launches don't log Productivity. Needs `0019_launch_ritual.sql`.
- **Runner:** steps sit side by side as cards (scroll sideways), numbered, ticked one at a time, ticks kept for the routine day (synced in the day record), progress "4/9 done".
- **Step kinds:** Step (optional link: tap the name to open it, e.g. Headway), Meditation (script editable under the step; tap the name to play), Journal check-in (#n: writes today's journal ✓ Check in #n, also editable in the Journal; writing in it ticks the step). Older rituals are read by name: "Meditation"/"Meidation" and "Check In #1".
- **Meditation crawl:** full screen, the script rolls up and away in teal, film-opening style, on synthwave (dark themes) or a snowy day (light themes). Top buttons: ✓ (check it off), pause/play, replay, ✕. Reduced motion shows it still.
- **Rituals card:** a picker at the top right like the routine picker (every ritual, plus edit and add); the chosen ritual fills the card. A Non-Negotiable named like a ritual brings that ritual up on the card.
- **Editor:** one row per step with its kind, link, script or check-in number; reorder and remove.
- **Fixed:** a timed launch with a ritual and no tabs couldn't be launched (button was disabled).
- Oct 17, 3:45 AM · Meditation crawl: words only show once they've cleared the synthwave horizon with a line of space (they fade in there instead of drawing over the grid). A line like "[Pause for five seconds]", "[pause 10]" or "[Pause]" (5 s) holds the crawl when it reaches the reveal line, shown as "· · ·" with a countdown by the buttons. The crawl now moves frame by frame (an unhurried reading pace) so it can hold; it ends once the last line has faded out at the top, and ✓ lights up.
- Oct 17, 3:55 AM · Ritual layout (Dan's sketch): plain steps are small tiles, four to a row (three on tablets, two on phones), number · name · tick on one line; meditation and check-in steps take full rows with their text box underneath. No sideways scrolling.
- Oct 17, 3:55 AM · Meditation crawl text in all caps, like the title.
- Oct 17, 4 AM · Meditation crawl: no title (just the words), and it starts partway up so the first line clears the horizon in about 7 s instead of 15.
- Oct 17, 4:05 AM · Meditation box on the ritual: same font, caps, letter spacing and line width (in em) as the crawl, centred and in teal, so each line breaks in the box where it will on screen; the box grows to fit instead of scrolling. The crawl's width is now set in em to keep the two in step (matches on laptop widths).
- Oct 17, 4:10 AM · Ritual layout follows the step order, for any ritual: plain steps before a meditation sit as tiles (two across) on its left with the meditation on the right; a check-in (or anything after) takes its own row. No meditation = just tiles; no check-in = no row (remove it in the editor). Stacks on narrow screens.
- Oct 17, 6:20 AM · Rituals: Duplicate in the ritual picker. Copies steps, links and meditation; each journal check-in moves to the next number (label too), and a '#n' in the ritual's name bumps the same way (otherwise '(copy)'). Opens in the editor to rename before saving. For Check-in #2 and #3 rituals in the Rise to Shine format.

## Oct 17, 6:40 PM
- **Journal runs on the routine day:** it resets at bed time like 26 Days (MWD Nights: 9 AM; HQ: 11 PM), named for the date you wake into, so a night shift is one page and the next shift opens a fresh one; the last one moves to Past Days. Theme / daily goal carries over until changed. Ritual check-ins write to the same day.
- **Change a day's date:** tap the date on today's entry; it opens the entry with a date box (refuses a date that already has an entry). Moving today's entry to another date opens a fresh page for today. Used for last night's entry, saved under the calendar date before this change.
- **Rituals layout:** plain steps as tiles (two across) with check-ins under them on the left; the meditation on the right takes the left side's height and scrolls inside (still crawl-width), so 10 or 15 steps fit. A ritual without a meditation is just tiles and rows. Stacks on narrow screens with a fixed-height scrolling meditation.

## Oct 17, 10:30 PM · Work Block #1: timed launches that log
- **Logs when checked off** (new row in the timed launch editor): Auto / Productivity / Activity / Rest (break) / Food / H2O / Vice. Activity and Break log the time allotted (Shiftwork Optimization = Activity 10 min every time, like Dan logs it); H2O Glass/Bottle, Food kcal and Vice weight log a fixed amount; Productivity logs time from Launch to Done (or the time allotted if nothing opens). Auto: launches that open tabs/apps log Productivity by time spent (as before); rituals and reminders log nothing.
- **LOG button:** a launch with nothing to open shows LOG instead of 🚀 (list and pop-up). One tap logs its preset and checks it off: no timer, no alarm. With nothing to open and nothing to log, the pop-up button is Done.
- **Hourly repeat:** From / Until (can run past midnight), every day. Each hour is handled on its own (skip = this hour); each LOG adds its own line (e.g. H2O a glass an hour on shift).
- Run `0020_launch_logging_hourly.sql` (adds log_kind, log_amount, until_time; allows hourly). Until then they keep working on this device.
- Oct 17, 10:55 PM · Design pass, header: date 28→24px and time 24→20px (laptop); headline 17→21px and mantra 16→20px; logo 40→54px to match the taller text (phone: 44px). Restore point saved as branch restore/v1-pre-design-pass (tags can't be pushed from Claude's side).
- Oct 17, 11:05 PM · Header (laptop): tabs on the bottom edge (active underline sits on the header border); ⚙, picker and date/time drop to the bottom with them; logo, headline and mantra centred in the space above.
- Oct 17, 11:05 PM · Header back to a little over its original height (190px on laptop) for white space; the extra room goes around the logo and headline.
- Oct 17, 11:15 PM · Overall settings: ⚙ menu has **Brand settings** (name, logo, headline, mantra, scrolling, password) and **Colour settings** (background, then Night mode and Day mode colours). Night mode = the dark backgrounds, colours unchanged. Day mode = the light backgrounds, defaults from the original palette: purple #8169af, teal #76caba, green #8fbf7f, pink #c47aa8 (deepened slightly on white for legibility). Each colour: the picker (gradient + dropper) and a hex box to paste into. Run `0021_day_colours.sql` to sync day colours.
- Card by card: 12px of room above the sticky NOW card so it isn't cut off.
- Clicking off any pop-up (on the dimmed page) cancels it, like ×. A press that starts inside (e.g. dragging out of a text box) doesn't count. The timed-launch reminder snoozes, as its × does.
- Oct 17, 11:25 PM · Images from the computer (no links): **Logo** in Brand settings (ideal 600 × 110 px; PNG keeps a see-through background, JPEG works; shown 54 px tall). **Your own background** in Colour settings, one for Night mode and one for Day mode (ideal 2560 × 1440 px JPEG, 16:9); it covers the built-in background with a light veil so cards stay readable. Images are shrunk in the browser (backgrounds to 2560 px JPEG ≈ 200–500 KB, logo to 1200 × 220 PNG) and saved with the settings so they sync. Run `0022_background_images.sql`; until then backgrounds stay on that device.
- Oct 17, 11:35 PM · Card by card routine: steps scrolling up fade out under the NOW card (40px fade) instead of being cut off at its edge; room at the bottom so the last step clears the card.
- Oct 17, 11:50 PM · Rockets: ⌄ beside the title shows/hides the rocket tiles; hidden by default, remembered per device. Timed launches always show. Edit opens the tiles; Launch all works either way. Dan: the card is strong and functional, design done.
- Oct 17, 11:55 PM · This Week: the month's theme shows as one bar across the bottom row (centred, spaced caps). Works whether the theme is a daily all-day event (merged when back to back) or one all-day event spanning the month (any all-day event of a week or longer counts as a theme).
- Oct 17, 11:59 PM · This Week, themes fixed: a theme is a one-day all-day event with the same name 7+ days in a row anywhere in the synced calendar (AUDACITY, CONSISTENCY), worked out fresh each time (no remembered list, so Sync can't change it and repeating tasks like SPRINT or DOWNLOAD aren't mistaken for themes). Themes merge into one bar and always sit on the last row. All-day events of a week or longer (OPTIMIZE LAUNCH! SHEET) keep the bar look but sit with the other events.
- Oct 18, 12:05 AM · This Week: every all-day event on the NORTH STAR calendar (the North Star area's linked calendar, or a Google calendar named North Star) is a theme, however many days are synced; the 7-day-run rule stays as a backup. New themes: make them on North Star.
- Oct 18, 12:05 AM · Rockets hidden = their buttons (✎, +, Launch all) hidden too; only Timed launches' + shows. Menu order: Launch Page · 26 Days · Tasks · Budget. This Week: long blocks stay one bar (Dan's call).
- Oct 18, 12:12 AM · Tasks on the Launch Page: Project, Description, Task, Status, Required and ✓ / ⋯ only (Info, Start, Time, Expense hidden), and the table fits the card so the buttons aren't cut off. The Tasks page keeps every column.
- Oct 18, 12:20 AM · Journal moods: 😕 removed (past days keep it); added 🥹 😬 😵‍💫 🤬 🤒 🏂 ❄️ 🌴 🥃 ✈️. Now 15 in three rows of five: 🔥 😄 🥹 🙂 😐 · 😬 😵‍💫 😫 🤬 🤒 · 🏂 ❄️ 🌴 🥃 ✈️.
- Oct 18, 12:50 AM · Card by card: routine card is solid (not see-through) so the fade band under NOW blends in instead of showing as a dark strip.
- Oct 18, 3:50 AM · Timed launch, Once: the date assumes today when switching to Once, and when opening a Once launch whose date is empty or already past.
- Oct 18, 4 AM · Timed launch What: type a new name or pick one used before (⌄ or by typing), so names keep the same format. Every dropdown uses our own ⌄, 16px in from the right edge (teal; deeper on light themes).
- Oct 18, 4:05 AM · Quote shows its line breaks (Shift+Enter) as typed. Card by card: NOW card sticks flush at the top of the routine card (was 12px above, so its top edge got clipped).
- Oct 18, 4:10 AM · A timed launch checked off (✓, LOG or Done) ticks the Non-Negotiable with the same name, like rituals do; either name can contain the other ('Work Block #1 - Launch Page Construction' ticks 'Work Block #1'). Only tick-kind Non-Negotiables; logged ones still tick from their logs.
- Oct 18, 4:15 AM · Log form: Note (and Vice 'What was it') is pick-or-type from notes used before + Non-Negotiables; saving a note that matches a tick-kind Non-Negotiable ticks it. Activity starts at × 1 (was × 3).
- Oct 18, 4:20 AM · Log Note dropdowns are per card: each log kind only lists notes typed on that kind before (Non-Negotiables no longer pre-filled). A matching note still ticks its Non-Negotiable.
- Oct 18, 4:35 AM · Food log: Meal dropdown (Breakfast/Lunch/Dinner/Snack) → Description (pick-or-type; picking one had before fills its calories) → How many → Calories each + Estimate ↗ (searches 'calories in …' in a new tab) → Time. Saved as 'Meal · Description', so a meal ticks its Non-Negotiable.
- Oct 18, 4:30 AM · Summary periods: 7 days · 26 days · All (was 30 days).
- Oct 18, 4:45 AM · Tasks filter pills stay on one row at any width; the ones that don't fit move under a ⌄ button at the end of the row (lit when the chosen filter is in there). Menu closes on pick, click-off, scroll or resize.
- Oct 18, 5:40 AM · Budget V.1 (branch budget-page): the BUDGET tab as a page like Tasks — Monthly fixed / Monthly variable / Annual / Planned with subtotals, monthly totals by budget category (annual ÷ 12), pick-or-type edit form. Import the BUDGET tab CSV (or JSON); Export CSV in the sheet's column order, which Sheets and this page both import. Needs 0023_budget.sql.
- Oct 18, 6:05 AM · Budget: monthly totals switch between Pmt category (default, biggest first) · Project · Budget category (sheet order); the choice is remembered per device. Budget merged to main.
- Oct 18, 6:15 AM · Budget top tightened: one square switch (list = pmt category · folder = project · four boxes = budget category) cycles the totals; sum boxes one short row (Monthly · by …); filter pills under them.
- Oct 18, 6:20 AM · Budget: fourth view 'by group' (Monthly fixed · Monthly variable · Annual ÷ 12 · Planned), first in the cycle (layers icon). Sum boxes are the filter now: click one to show only its lines, click again or Monthly for everything; pills row removed.
- Oct 18, 6:25 AM · Budget project chips match Tasks: the sheet's project name shows as your Project's chip and colour (DAN MONK → DANMONK26).
- Oct 18, 6:45 AM · Code cleanup (no visual change; 22 screenshots incl. dialogs + day theme compared before/after): removed unused code (old alert prefs, DateLine, toTomorrow, journalDate, ActiveRoutine); removed 47 CSS rules for classes no longer used; merged 54 selectors that were defined 2–4 times into one rule each (24 left as-is where merging could change the cascade). README + BRIEF brought up to date; 0007 double number documented.
- Oct 18, 6:55 AM · Budget form's Project list includes all your Projects.

## Mobile layout · Oct 30, 2026 (phones, ≤640px)

Sketched by Dan on paper, decided in chat, then built.
- **One-item menus:** on phones every menu shows only the item you're on with a ∨ to the rest (`OneMenu`). Header menu → "LAUNCH PAGE ∨"; Timed launches tabs → "ACTIVE 5 ∨" (counts kept).
- **Header:** logo · tagline · mantra · date and time, then one row: menu ∨ on the left, ⚙ Settings + Routine on the right. Still slims down on scroll.
- **Journal card:** only today shows; tapping the date opens past entries (the full Journal). The Past days list is hidden on phones.
- **Calendar:** 3 days at a time starting today ("Next 3 days"); swipe left/right moves 3 days (arrows still work). Swipe (`useSwipe`) is meant to spread to the other cards.
- **Parked:** Tasks + Budget summaries (cards of three per category, swipe between categories); what swipe does on Timed Launches.

## KNOWLEDGE!B4SE · Nov 6, 2026 (KB-023 to KB-028)

The Knowledge Base tab: search, browse and open any lesson, slide or cheat sheet. Page `#kb`, tab after Records.

- **KB-023 Tables** (migration 0039): kb_courses → kb_decks (kind deck | sheet) → kb_slides, row-level security like every other table. `kb_slides.fts` weights title + tags highest, then eyebrow, slide text, notes. `kb_search(q)` matches every word, the last one as a prefix ("pund" finds Pundit), and runs as the caller.
- **KB-024 Extractor** (`scripts/kb-extract.mjs`, tests in `scripts/kb-extract.test.mjs` on made-up decks): reads saved deck files (deck.json + slides) and design canvases (canvas.json + boards), works out section, eyebrow, title, slide text, notes, tags and Dan's work, and writes `kb-index.json` (or SQL). Keys, tokens and credential-looking strings are scrubbed. Run from a Claude chat; the manifest and the index file never go in the repo.
- **KB-025 Search:** one box, results grouped by course and deck, with the slide's eyebrow, a snippet with the match marked, tags and **Open at slide** (deck URL + `#slide-N`, new tab). Filters: domain (when there's more than one), course, section, Dan's work. Offline it searches titles and tags from the copy kept on the device.
- **KB-026 Browse:** domain → course → deck → sections → slides. A course card on the Search page opens that course here.
- **KB-027 Cheat sheets:** each canvas with its pages; links out to the canvas.
- **KB-028 Import** (↓ in the page header): picks a kb-index.json, checks every link points to a claude.ai artifact, then upserts courses and decks and replaces each deck's slides. Re-importing is safe; decks not in the file are left alone.
- v1 opens the artifact; rendering slides inside the app is a later option.

### KNOWLEDGE!B4SE redo · Nov 6, later (V20-030)
Dan didn't love the first layout: rebuilt from the "Knowledge Base Wireframe" canvas.
- **Own white page** whatever the theme. The big header (headline, mantra, clock, routine picker) is dropped here; a slim white bar keeps the logo, the page menu on the right and ⚙.
- **1 Home:** Dan's KNOWLEDGE!B4SE drawing (public/knowledge-b4se.png), round beige search with the neon button, "Search in" course pills, Courses (→ Browse) and Recently opened (this device).
- **2 Results:** wordmark + search bar + Browse; pills with counts (All, sections, Cheat sheets, Dan's work) + course pick; ranked cards with a mono breadcrumb, the top one outlined teal; Open at slide / Open deck / Dig deeper →; a beige Preview that follows the card you hover.
- **3 Dig deeper:** breadcrumb, eyebrow, title, the slide's text, Open deck at slide N / Open full deck, up to 6 slides of the same section as thumbnails, Notes; side: the whole deck by section (this slide highlighted), Also appears in (shared tags in other decks), Tags (tap to search).
- **5 Browse:** one course open at a time like the wireframe (teal outline), table Deck · Slides · Dan's work · Open; tap a deck to list its slides, tap a slide for its Dig deeper page.
- 4 (viewer) stays as opening the artifact at the slide.

### KNOWLEDGE!B4SE · Dan's tweaks · Nov 6 (V20-031)
- No header on this page: no LaunchPage logo, no bar, no lines. Just the page menu + ⚙ top right (tab underline 2px neon teal like the LaunchPage tabs, uppercase).
- Home: KNOWLEDGE!B4SE centred. "Search in" course pills replaced by parent groups: ALL / SOFTWARE DEVELOPMENT / MARKETING / FINANCE / CFA / MWD (empty ones dashed until something's imported there). Results' scope dropdown uses the same groups.
- Search bar from Dan's original wireframe: slim beige bar, "Search." placeholder, round neon-teal icons with the LaunchPage purple outline (💡 left opens Browse, 🔍 right searches).
- Courses and Recently opened show 3 rows each ("Browse all 5").
- Follow-up (Dan): the five groups are real parent groups, some just have no pages yet, so all pills look the same. CFA stays its own group (not under Finance).

### KNOWLEDGE!B4SE · Dan's tweaks round 2 · Nov 6 (V20-032)
- Page menu sits exactly where it does on the Launch Page (left, bottom of the same 190px header height, LP tab style); ⚙ on the right in the LP spot. No header, no lines, no footer line or logo.
- Home vertically centred. No 💡. Search bar squarer (12px), "Search." placeholder, no focus ring, LaunchPage icon button (night square, purple edge, beige icon); offset right of the wordmark like Dan's original wireframe.
- Stats line removed; Import moved to ⚙ → Import knowledge base (the empty page still shows an import link).
- Round 3 (V20-033): ⚙ on its own in the very top-right corner of this page; search back to a rounded pill with a round dark-blue button (lavender edge, beige icon); wordmark + search centred in the space, pills and cards pushed to the bottom.
- V20-034: group pills open that group's curriculum (Browse filtered to the group, pills to switch, "Nothing in MWD yet" until imported). Group page has its own search (searches just that group) and a count line (courses · decks · slides).
- V20-035: home search matches Dan's drawing exactly (bar as wide as the wordmark, starts ⅓ in, overhangs ⅓; no offset under 900px). Search button = the Tasks 🔍 tool button (same icon and weight, lavender edge, beige icon, teal hover) on dark blue, round. ⚙ moved to the top-right corner.
- V20-035 follow-up: search button back to the 2px lavender ring + bold beige icon (the thin Tasks edge looked black on white).
- V20-036: inner pages (Results, Dig deeper, Browse) get one KNOWLEDGE!B4SE header on the menu's left edge, pinned on scroll; everything below aligns to the same edge (no centred column).
- V20-037: inner pages put the wordmark + page title (headline caps, purple subline) up top in the Launch Page's logo/headline spot; search, pills and content stay exactly where they were. Recently opened rows stack the slide title over its course · deck · slide line.
- V20-038: inner pages tightened (smaller gaps under the header, pills and content start higher).
- V20-039: inner pages chiller: search (and Browse link) moved up into the header beside the title; more white space under the menu; Results and Browse centred. Browse course cards in Dan's house style (lavender border, neon offset shadow, night header, lilac highlight rows); closed courses get a soft lilac outline.
- V20-040 (Nov 7): Programs. Domain → Program → Course → Deck (migration 0040 adds kb_courses.program + program_sort). Software Development: UX Design (York U: UX Design Fundamentals + the Figma cheat sheet), Product Management (Intro to PM, Data for PMs), Web Development (Le Wagon: Full Stack). CFA: CFA Program (Level 1). MWD: MWD Fundamentals (MWD Basics), Field Manuals (CNRL Dual Telemetry). "Extras" course removed (its sheet moved first). Browse shows each program as a heading over its course cards; Home card lists Programs. Deck rows striped #f5f5eb, open row lilac. Import keeps an existing program when an older index has none; the extractor carries program/programSort.
- KB-032 (Nov 7): palette update to match Dan's day-mode teal: teal on light #0DAEAA (was #2F7A6D), tint fills lavender #E9E2F4 (was mint #DDF1EC), stronger tint mist #C9C2E6. Tokens --kb-teal / --kb-tint / --kb-tint-strong; small text that was teal now purple or night (#0DAEAA is 2.7:1 on white). Active tab underline #0DAEAA. Neon stays on night only (search button, open course card shadow = house table style).
- KB-033 (Nov 7): Dan's call: count text (Programs card, Browse course counts) and 'Browse all' link now teal #0DAEAA instead of purple.
- KB-034 (Nov 8): finished decks open inside KNOWLEDGE!B4SE (slide viewer: 16:9 scaled to fit, swipe / ‹ › / arrow keys, Notes, full screen, Claude ↗ to edit). Slide designs stored in kb_slides.html (migration 0041, applied), sanitised again in the app (allow-list; no scripts, frames, outside URLs) and drawn in a shadow root; x-icon (Lucide), x-shape, x-connector drawn in-app. Decks still being built stay claude.ai links (kb_decks.hosted false) until imported with their slides. Cheat-sheet canvases: next pass.

## Tasks · overdue steps (V20-043, Nov 9)
- Bug Dan caught: seven steps under L4UNCH P4GE BETA were dated Nov 8, never ticked, but nothing showed OVERDUE and Due today stayed at 0. Steps travel with their task, so only the task's own Required date (Dec 8) was checked.
- Fix: a task goes to Due today when any open step is due today or earlier, and its status reads DUE / OVERDUE from the earlier of its own date and its earliest open step. Steps that are due show their own DUE / OVERDUE badge. On the Launch Page, Due today shows just the due steps under their task. Ticking the last due step sends the task back to its usual group.

## Timed launches · steps in one launch: tried and rolled back (V20-044, Nov 9)
- Built a step picker at ⋯ → Create launch and a "What did you finish?" checklist at Done, then reverted the same night (Dan's call): starting from the ⋯ menu wasn't the right way in, and steps can't be added or changed in Edit timed launch. Redesign it in the beta, with steps managed inside the timed launch itself. The data side still works the same: several tasks can share one launchId, and Done ticks all of them.
- Beta build plan (Dan, Nov 9): 1) In Edit timed launch, Description becomes a task list: each line a linked task or step, added, removed and reordered there; the reminder lists them and Done asks which got finished. 2) Then the task ⋯ menu's Create launch offers "Add to timed launch" (pick an existing one, e.g. Work Block #2 at 1:00 AM) as well as a new launch.

## BURN OUT BOUNCE BACK (V20-547, Dec 1)
- Dan, Dec 1: after a few lost days there were 11 missed timed launches (Nov 26–30) plus overdue tasks, steps and Planner decisions, each one to reschedule by hand. Now one sheet re-fits them all.
- A floating **Bounce back** pill (count badge) sits over the header, centred, and only shows once 3 or more things have slipped. Phones: bottom centre, icon + count. Hidden on off days and on KNOWLEDGE B4SE.
- What counts (`lib/bounceBack.ts › gatherSlipped`): missed one-time timed launches (the Missed tab's runs); open tasks and steps past their Date required (not repeating, not done, not deleted; a task tied to a missed launch moves with it); Planner decisions past decide-by that aren't decided / done and aren't linked to a task (linked ones follow their step). Missed runs of repeating launches aren't moved, they come round again: one tick clears them from Missed.
- How it fits (`planBounce`): oldest first. A timed block keeps its own time of day if that's free, else the next free start that day, else the next day. It never lands on another launch, a timed task (1 h) or a timed calendar event (ours or Google's, 1 h); all-day events don't hold time. Off days are skipped. Each day is held to a cap of blocked hours (existing + moved in; 6 h default, 4 / 5 / 6 / 8 to pick). Today starts at the next quarter hour. Undated items (tasks, steps, decisions) go 3 a day.
- The sheet: From today / From tomorrow, the daily cap, then the preview by day (+hours per day). Untick anything to leave it as it is; the rest re-fit around it. **Bounce back N** saves launches (their linked tasks follow), tasks (calendar and decisions follow, as on any task save) and decisions in one go.
- V20-548 (Dan, Dec 1): the Bounce back button moved from floating over the header to right beside the header time (same pill, count badge; icon + count on phones).

## Beta guide at /guide (V20-549, Dec 16)
- Dan, Dec 16 (Expansion #4): the watched walkthroughs never happened, and the setup gate says testers set up **alone**. So the beta goes self-serve: invite, don't schedule, and give every tester the same written guide.
- `/guide` is a public page (signed in or out), white-sheet look like Welcome: accept the invite → the 4 setup steps (incl. Always allow pop-ups for rockets) → what Launch / Snooze / Skip / Move to tomorrow do → first week (one timed launch a day, Tasks, Bounce back) → Feedback flag, day-7 and day-14 questions, hello@l4unchp4ge.com.
- Linked from Welcome's footer (**Beta guide**, beside Request an invite) and from the Feedback sheet (**Stuck on something? Read the beta guide**, new tab). Meant to go in every invite email.
- Same words as the Claude Doc "L4UNCH P4GE beta: getting started guide"; edit both together.
- Still main only: testers' `production` branch needs it (with the day-7 / day-14 check-ins) before invites go out.

## Day-7 / day-14 check-ins + gates per tester (V20-550, Dec 16)
- Dan, Dec 16 (Expansion #4/#5): self-serve beta. The gates get filled without Dan in the room.
- **Day 7** (a week after setup): "Your first week", five questions (setup, a finished timed launch + what for, what confused you, what you never opened, one change). **Day 14:** "Two weeks in", the fit question (Very / Somewhat / Not disappointed) + an optional reason. Testers only (not Books, not admin), after "How was setup?", one at a time. **Later** hides it until tomorrow; it never blocks the app. Answered once each (`account.day7At` / `day14At`).
- Saved to `feedback` as kind `day7` / `day14` with `answers` (jsonb) (0078; backup.feedback_v20_550). They show in ⚙ › Beta Testers › Feedback ("Day 14 fit: …").
- **⚙ › Beta Testers:** under each tester, gate chips: Setup (minutes, over 10 flagged) · Routine days · Launches (one-time, done of due, %) · Launch days · Day 7 (answered / due date) · Fit (answer / due date). Read per tester, never totals. Needs 0079 (admin_beta_overview gains the columns); without it they show dashes.
- **Preview / test:** add `?checkin=7` or `?checkin=14` to the address to open one now. A preview saves with page "preview" and doesn't mark the account answered.
