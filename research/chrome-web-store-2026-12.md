# Canvas extensions on the Chrome Web Store (December 2026)

Every extension that came up for ten Web Store searches ("canvas", "canvas lms", "canvas grades", "canvas dark mode", "canvas student", "instructure", "canvas quiz", "canvas assignments", "canvas gpa", "canvas download") was collected on 2026-12-03, about 670 in all. The 321 about Canvas LMS were kept, and each listing was read in full. Recent reviews were also read for the 17 biggest. The full list with user counts is in [cws-canvas-extensions.csv](cws-canvas-extensions.csv). Each batch's detailed notes (every extension's features and every idea found) are in [chrome-web-store-2026-12-notes.md](chrome-web-store-2026-12-notes.md). Listings are the developers' own claims; none of the extensions were installed. Edge Add-ons and Safari are covered in [edge-safari-2026-12.md](edge-safari-2026-12.md).

## The market

- **Two big extensions, then a cliff.** BetterCampus (formerly Better Canvas) has 2M users and Tasks for Canvas has 1M. After them come Canvas Quiz Loader and Canvas Dark Mode at 50K each. Everything else is under 10K, and nearly all of it is under 1K. canvas++ (28 users) sits in that long tail with dozens of extensions launched this autumn.
- **Both big ones are losing goodwill.** BetterCampus now has accounts, in-app purchases and declared "User activity" collection. Its low reviews name that ("I don't want to have to make an account", "U have to pay") along with dark mode text "that blends in with the background". Tasks for Canvas was folded into BetterCampus: of its 90 latest reviews, 40 are 1 to 3 stars, asking for the old simple version back ("simple and straightforward", "bloat extension"). One points people to "Simple Canvas Tasks… super lightweight and non invasive". canvas++'s pitch (no account, nothing collected, light) is exactly what these reviewers are asking for.
- **Dark mode is mostly done badly.** The 1 to 3 star reviews of Canvas Dark Mode (50K) say text ends up the same color as the background, and tables, headers and popups stay white. canvas++'s contrast pass and visual tests answer that complaint directly, and the listing should say so.
- **Custom domains trip up competitors.** Reviews say the extension "works for canvas.santarosa.edu but not canvas.sonoma.edu" (Canvas Dark Mode) and "can't change the site access settings to allow my LMS" (Pimp My Canvas). canvas++ already handles custom domains, so that belongs in the listing too.
- **A large share of the "canvas" results are cheating tools:** AI quiz solvers, tab-switch detection blockers, and "hack" extensions. Several bundle an "answer saver" for retakes. A few listings state up front that they never touch quizzes (FixCanvas, Canvas+), which is a positioning line we can use.
- **Abandoned but still installed:** grade calculators and theme editors. Canvas Easy Grader (8K, last updated Jan 2023), Pimp My Canvas (3K, Feb 2023), Canvas GPA Calculator (7K, Apr 2024) and Canvas Final Grade Calculator (1K, Jan 2024) are niches canvas++ can take over.

## The planned quiz feature has a new problem

Canvas now detects Canvas Quiz Loader. Its recent reviews describe a red flash on retakes, then a screen titled "Integrity Check Failed" saying an extension "known for academic dishonesty" was found and must be turned off. The timer keeps running meanwhile. Users also say it "only loads the first couple of questions" now. No Instructure documentation of the check turned up, only these user reports ([reviews](https://chromewebstore.google.com/detail/canvas-quiz-loader/pfagnepdndhkmilceinbebdfbmiddagl/reviews), [chrome-stats](https://chrome-stats.com/d/pfagnepdndhkmilceinbebdfbmiddagl/reviews?hl=en)).

What that means for canvas++: if retake marking puts canvas++ on that list, every canvas++ user would be stopped at the start of a quiz, including people who only use a theme. That's a much bigger cost than the feature is worth. Working around the check isn't an option. Decision (2026-12-03): the feature is shelved. PLAN.md keeps the design for reference.

## What to take, best first

Each entry says who offers it, why it fits, and how canvas++ could do it better. All of these fit the constraints (local only, small, off by default) unless noted.

### 1. To Do sidebar: take in Tasks for Canvas's users

- **Weekly progress rings.** Tasks for Canvas (1M) and Canvas Chart (8K) both have them, and Tasks' reviewers say the rings are what they miss ("I loved using my rings", "I just would like my old progress bar"). Better: one thin ring or bar per course at the top of the existing sidebar, in the course's card color, with no confetti or streaks.
- **Your own tasks, saved as Canvas planner notes** (`/api/v1/planner_notes`). Tasks, Canvas Chart, BetterCampus and about ten small ones have custom tasks. Almost all keep them in extension storage. Only two tiny ones (Tools for Canvas, Coursedeck) save them to Canvas, where they sync to the Canvas phone app and other devices without a backend. canvas++'s check circles already write to the planner, so this is the same mechanism. Repeating weekly tasks are a common ask.
- **Range and filters:** this week vs. next week, a Missing filter, and a course filter. Tasks (1M), BetterCampus, Canvas Refined, K12 Helper and Canvas+ have these. Better: one small range control and a Missing chip, not a settings page.
- **Unread announcements** as a group in the sidebar, cleared through Canvas. Tasks (1M), Simple Canvas Tasks and Cortège have this.
- **Preview on hover:** an assignment's description in a popover, fetched only on hover. BetterCampus (2M) and Canvas To Do List (182) have this.

### 2. Grades: the most-copied features in the store

- **"What do I need?"** Type a goal (an A, or 90%) and see the score needed on the remaining work or the final. This is the most duplicated feature in the whole search: Canvas Easy Grader (8K, stale), Canvas Final Grade Calculator (1K, stale), Canvas Grade Calc (60), Canvas Target Grade Calculator, CanvasGradesPro (596), Best Student Canvas, Orbit and Studyline. canvas++'s "0.33% to A-" hint is halfway there. Better: put it inline in the breakdown, respecting drop rules and weights, which most competitors admit they skip.
- **An estimate when the teacher hides the total**, computed from the group weights and scores. Several listings call it their main feature: Canvas Analytics (3K), Canvas GPA Calculator (2K), CanvasGradesPro (596), and Power Tools ("killer feature nobody else has"). A Canvas GPA Calculator review complains about exactly this. Today canvas++ leaves these courses alone. Better: label it clearly as an estimate.
- **Pretend assignments** (a fake row with a score) feeding Canvas's own What-If. Easy Grader (8K), Crystal Canvas (89) and Power Tools (307) have this.
- **Where you stand vs. the class:** median and quartiles from the score statistics Canvas already gives students when the teacher allows it. Canvas Analytics (3K), Canvas Toolkit (1K) and Canvas Class Average (792, 323) have this. Better: a small min/median/max bar in the tidy grades table, with no extra requests.
- **GPA calculator:** fills in the current courses, credits typed once, 4.0/4.33/5.0 scales, weighted or cumulative. BetterCampus (2M), Canvas GPA Calculator (7K and 2K), VibeStyle (872), CanvasGradesPro and many small ones have this. Better: one line on the All Grades page using canvas++'s existing letter scales, with credits in `storage.sync`.
- **Blur grades until hover,** for screen sharing or just not wanting to see them. BetterCampus, Canvas Refined, Aurora, Homeroom and Best Student Canvas have this, and Crystal Canvas calls it "Chill Out". It's a few lines of CSS across cards, the sidebar, the Grades page and search.

### 3. Small wins

- **Scheduled dark mode: done for sunset to sunrise.** BetterCampus, Canvas Refined, VibeStyle (872) and Best Student Canvas have this. canvas++ added a sunset-to-sunrise schedule next to System on 2026-12-03. Hours you pick yourself are the only part left, and only worth adding if someone asks.
- **Files in ⌘K search that aren't in any module.** Super Canvas (982) is a fuzzy course-file search, and Canvas Refined and Modern Canvas search files too. canvas++'s search already finds files placed in a course's modules, but not files that live only in the course's Files area. Covering those takes one more request per course, and some courses hide Files from students.
- **"Worth 12% of the grade"** beside items due, from the group weights the grade breakdown already reads. Canvas+, Kandue, Orbit, Crunch and Planner for Canvas have this, and it answers "what should I do first" without a ranking algorithm.
- **Changed since your last visit:** due dates that moved (old date struck through), and new assignments and grades, found by comparing against what was stored last time. Canvas Harness, Canvas+, Soma and CampusPilot have this.
- **Calendar sync without a server:** a "copy your Canvas calendar feed" button, using the feed Canvas already gives every user. Kandue and Study BFF do it this way, while others generate .ics files or run servers.
- **More things to hide,** in the spirit of the logo and footer switches: Recent Feedback (BetterCampus), the course menu tabs you never use (Silk, Orbit, mCanvas), and global nav items.
- **Collapse and expand all** on Modules, Assignments and Grades, and jump to the current week's module. Canvas LMS Mods (5K), Canvas Modules Organiser (262) and Canvas Module Navigator have these.
- **Course-colored tab icons,** so a row of Canvas tabs can be told apart. BetterCampus has this.
- **Theme share codes** for the planned theme editor: a string to paste, instead of a community theme server. BetterCampus, Orbit, Best Student Canvas and VibeStyle export themes. BetterCampus's theme browser needs its server and accounts.
- **Download a module's files** with one button that just starts the browser's own downloads. Course Downloader (3K, 4.9 stars), Canvas files Downloader (3K) and Canvas Downloader (1K) have heavier versions. Full course archives are a separate product: recommend Canvas Course Downloader rather than rebuilding it.
- **A check before submitting** that names the file and the assignment. Canvas Pre-Submission Preview has 238 users for only this.

### 4. Probably not

- **Quiz answer strikethrough** (Canvas Quiz Strikethrough, 1K) is a fair study aid, but any script on quiz pages carries the same detection risk as above.
- **AI** (summaries, tutors, solvers, "copy course for ChatGPT"), Notion/Gradescope/Google Calendar sync, focus timers, streaks, confetti, mascots, wallpapers and animated themes, theme marketplaces, PDF annotators. These need a backend or an account, cost far more than 20 KB, or work against the minimal pitch.

## Competitors to watch

- **Canvas Refined** (3K, 4.8): open source, a "classic BetterCanvas" for people who left BetterCampus, and reviewers send each other to it. Heavy (widgets, wallpapers, focus timer), so it's the "everything" option, while canvas++ is the light one.
- **Simple Canvas Tasks** (207, updated Nov 2026): makes the same "lightweight, no servers" pitch for the To Do sidebar, and Tasks for Canvas reviewers recommend it.
- **Tools for Canvas, Bedre Canvas, Best Student Canvas, Orbit:** a handful of users each, but closest to canvas++ in approach (per-feature switches, local only, Canvas planner sync, small UI).

## Ideas for the store listing

- Lead with "no account, no paid tier, collects nothing". BetterCampus's and Tasks for Canvas's unhappy users are searching for exactly that.
- Say that dark mode keeps text readable, with a screenshot of a table and a popup. Those are the dark mode complaints.
- Say that it works on your school's own Canvas address.
- Say that canvas++ never touches quiz answers.

## The Featured badge

Chrome team members give the badge by hand. Google says they look at two things: whether an extension follows the store's [best practices](https://developer.chrome.com/docs/webstore/best-practices) ("an enjoyable and intuitive experience, using the latest platform APIs and respecting the privacy of end-users"), and whether its listing is "clear and helpful for users, with quality images and a detailed description" ([Google blog, April 2022](https://blog.google/products/chrome/find-great-extensions-new-chrome-web-store-badges/)). The badge can't be bought, and Google publishes no checklist that guarantees it ([discovery docs](https://developer.chrome.com/docs/webstore/discovery)). Ratings and user counts aren't listed as criteria: a Featured listing seen in December 2026 had 17 ratings and hadn't been updated since 2023.

**How to ask.** The 2022 blog says to nominate through [One Stop Support](https://support.google.com/chrome_webstore/contact/one_stop_support), under "My item → I want to nominate my extension…". The current developer docs don't mention this route, and fetching the page without signing in didn't show the menu, so check it while signed in to the developer account. Search snippets also mention a trial with three conditions: it's an extension, you own it, and its core features work without another account or payment. canvas++ meets all three.

**Where canvas++ stands (checked 2026-12-09):**

- Meets it: Manifest V3. Only `storage`, `scripting`, `activeTab` and `alarms` are required; `notifications` and host access are optional. No remote code, no account and no data collection, and [PRIVACY.md](../PRIVACY.md) matches the Privacy tab text in [store/listing.md](../store/listing.md). End-to-end tests in Playwright. Its only WebSocket is the dev-server reload, which runs in the background script and only under `wxt` serve, so it never keeps Canvas pages out of the back/forward cache.
- Meets it: the listing. Five 1280×800 screenshots, a 440×280 promo tile, a 1400×560 marquee and a detailed description.
- Missing: a listing video. The best-practices page suggests "screenshots and a video".
- Unknown: whether the publisher is verified in the developer dashboard. That isn't needed for Featured, but it's half of the Established Publisher badge, which is automatic once the account is verified and has had a few months with no policy violations.
