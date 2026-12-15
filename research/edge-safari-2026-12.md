# Canvas extensions on Edge Add-ons and Safari (December 2026)

Collected on 2026-12-04, as a follow-up to [chrome-web-store-2026-12.md](chrome-web-store-2026-12.md). These numbers come from the stores' own data. None of the extensions were installed.

- **Edge:** the Edge Add-ons store's search API (`/addons/v4/getfilteredorderedsearch`), every page, for 27 searches: canvas, canvas lms, canvas grades, canvas dark mode, instructure, better canvas, canvas student, canvas todo, canvas quiz, canvas theme, and the names of the Chrome leaders (Tasks for Canvas, Quiz Loader, Betterizer, Canvas Refined, Pimp My Canvas, …). Install counts are from each listing's detail data (`activeInstallCount`).
- **Safari:** Apple's iTunes Search API across the Mac, iPhone and iPad stores for 24 searches, plus a web search. Apple's API indexes Safari extensions poorly and gives no install counts, only ratings. A Safari extension nobody has rated may have been missed.

## In short

- **Edge is a smaller copy of the Chrome market, with the middle missing.** BetterCampus is the only big Canvas extension on Edge, at 25K installs against 2M on Chrome. Tasks for Canvas, Canvas Quiz Loader and Canvas Dark Mode, the next three on Chrome, aren't listed on Edge at all. After BetterCampus come an AI quiz solver (4K), a GPA calculator (1.3K) and an AI homework helper (840). Everything else has a few hundred installs or fewer.
- **Nothing on Edge does themes or dark mode for Canvas except BetterCampus.** A search for "canvas dark mode" on Edge returns only general dark-mode extensions. The one small "debloated" Canvas extension has 13 installs. A canvas++ listing would be the second Canvas theme extension in the store.
- **Edge users can already install canvas++ from the Chrome Web Store**, since Edge allows extensions from other stores. But Edge users who search in Edge's own store don't see us. Listing there takes the same zip, with no code changes.
- **Safari has almost no Canvas extensions, and BetterCampus isn't there yet.** BetterCampus's site lists Safari as "coming" with a waitlist. The Canvas Safari extensions on the App Store all launched in the last two months, and none has a single rating. A community port of Better Canvas for Safari exists on GitHub (0 stars, not in the App Store).
- **Safari is the one store where canvas++ could arrive before BetterCampus.** It costs more though: an Apple developer account ($99 a year), an Xcode wrapper app, App Store review, and work on the Safari gaps PLAN.md already names, like notifications.

## Edge Add-ons: Canvas LMS extensions

Out of about 130 results across the searches, these 23 are for Canvas LMS. The rest were general dark-mode tools, Canva tools, HTML canvas fingerprint blockers, and new-tab themes.

| Extension                                                                                                                      | Developer          | Installs | Rating   | Updated | What it says it does                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------ | -------: | -------- | ------- | ------------------------------------------------------------------------------------- |
| [BetterCampus (prev. BetterCanvas)](https://microsoftedge.microsoft.com/addons/detail/njadeheflgjfodjlcopjnjalhihbjbco)        | BetterCampus, Inc  |   25,177 | 4.6 (10) | 2026-09 | Feature packed extension for Canvas                                                   |
| [Quiz Solver AI](https://microsoftedge.microsoft.com/addons/detail/aogfgaijhmbepbkclndghlhcnpdaanpi)                           | OnlevelUp          |    4,011 | 3.5 (10) | 2026-11 | AI quiz answers (a cheating tool)                                                     |
| [Canvas GPA Calculator](https://microsoftedge.microsoft.com/addons/detail/kjljmlkojppfklkhdifcbbkhbalhmgfm)                    | Gavin Ho           |    1,262 | 5.0 (1)  | 2026-05 | Calculates Canvas grades and GPA                                                      |
| [Campus AI - Canvas AI Homework Help](https://microsoftedge.microsoft.com/addons/detail/nhafilfhcpaojcmnmcabmpkblpepfhho)      | CanvasAI           |      840 | 5.0 (8)  | 2025-09 | AI answers to questions (a cheating tool)                                             |
| [InstantDownload for Canvas](https://microsoftedge.microsoft.com/addons/detail/iiiggfjmfafpnfbdfhknghkcpihkmbbj)               | legelf             |      252 | none     | 2024-10 | Downloads module files without opening their page                                     |
| [Gradepeek](https://microsoftedge.microsoft.com/addons/detail/oljmofbbkahldogpkgmbppalddoldidd)                                | Richard Kirk       |       52 | none     | 2022-01 | Grades and due dates in a popup                                                       |
| [StudyFox AI](https://microsoftedge.microsoft.com/addons/detail/epioiiladcdceepmeefnkecclnplamea)                              | ApphanceLimitedPro |       51 | none     | 2026-02 | AI quiz answers (a cheating tool)                                                     |
| [Canvas Course Downloader for Canvas LMS](https://microsoftedge.microsoft.com/addons/detail/emhdfhcmiabgphmeohfplkbeloeamjak)  | jasp-nerd          |       44 | none     | 2026-11 | Downloads a whole course: files, pages, assignments, grades                           |
| [CanvasGradesPro](https://microsoftedge.microsoft.com/addons/detail/dkadhefpldiidbefcmcffhnfcdmkigfm)                          | CanvasGradesPro    |       34 | none     | 2026-11 | Grades, GPA, and the score needed to reach a target                                   |
| [Canvas Copilot](https://microsoftedge.microsoft.com/addons/detail/cioemoikmfnbfecljehcdhacmcefgplg)                           | yuchenyang         |       23 | none     | 2026-10 | AI notes from lecture subtitles, quiz help                                            |
| [Debloated Dashboard for Canvas](https://microsoftedge.microsoft.com/addons/detail/aelpdgjnpmlgpkhfdipmilbblajfmjjn)           | WiredByCam         |       13 | 5.0 (1)  | 2026-10 | Light, private tweaks: dark mode, better to-do, GPA. The closest in pitch to canvas++ |
| [ASU-Canvas Video progress tracker](https://microsoftedge.microsoft.com/addons/detail/oblmmignfnefajjiidikdmcbfaijblnd)        | JunqiWang-ASU      |       10 | none     | 2025-04 | Saves video progress (ASU only)                                                       |
| [Canvas Buddy](https://microsoftedge.microsoft.com/addons/detail/gbgdnaimojkipkbngdbjaelpdcophfcg)                             | omsimservices      |        7 | none     | 2026-09 | "All-in-one assistance"                                                               |
| [Canvas Timer Sticky](https://microsoftedge.microsoft.com/addons/detail/lgkeopdohiogjpdkifmpcjmalgchgilf)                      | Paulina Loor       |        4 | none     | 2025-08 | Keeps the quiz timer on screen                                                        |
| [Canvas ReadSpeaker Remover](https://microsoftedge.microsoft.com/addons/detail/mhgipfollljpbiigccdchdcpidhioone)               | Luca Giannotti     |        4 | 5.0 (1)  | 2025-08 | Hides the ReadSpeaker button                                                          |
| [Canvas SpeedGrader AI Assistant](https://microsoftedge.microsoft.com/addons/detail/naojiiihjfopfjhlgkbknkmeoflkihle)          | Babu George        |        2 | none     | 2026-08 | AI feedback drafts in SpeedGrader (teachers)                                          |
| [FocusUp for Canvas](https://microsoftedge.microsoft.com/addons/detail/ofdmndgflabkggfcammonmnhkmmpoege)                       | focusUp            |        1 | none     | 2026-09 | Imports assignments into the FocusUp app                                              |
| [Canvas Files Downloader](https://microsoftedge.microsoft.com/addons/detail/ckalmkigdcaldpcmiakeooecdimnhnli)                  | Lakeside Digital   |        0 | none     | 2026-11 | A course's files as a ZIP (paid tier)                                                 |
| [Download All Course Files for Canvas LMS](https://microsoftedge.microsoft.com/addons/detail/laegdldcddebampooajbgddadbacijgh) | Browser Bits       |        0 | none     | 2026-08 | Course files in module order                                                          |
| [SpeedGrader Comment Library](https://microsoftedge.microsoft.com/addons/detail/nidghikifmdkccadnlggmompagecjolo)              | Lakeside Digital   |        0 | none     | 2026-11 | Saved feedback comments in SpeedGrader (teachers, paid tier)                          |
| [Canvas 作业截止提醒](https://microsoftedge.microsoft.com/addons/detail/bgenljcphheakidpcddocmnhfcpcpcno) (deadline reminders) | welt               |        0 | none     | 2026-11 | Due countdowns and phone pushes through ntfy                                          |
| [Canvas MCP Sync](https://microsoftedge.microsoft.com/addons/detail/hkeacbecfocgcpongnihnapfnblcoknb)                          | Kazuha Mo          |        0 | none     | 2026-11 | Sends course snapshots to the user's own AI portal                                    |
| [Tools for Canvas](https://microsoftedge.microsoft.com/addons/detail/ikjphcnceokbkakpdjikaknlkhiplinf)                         | Tools For Canvas   |        0 | none     | 2026-11 | Weekly to-do, missing work, due dates                                                 |

Also on Edge, for other LMSs: DarkSpace (Brightspace dark mode), Bb Atelier (Blackboard Ultra themes), LMS Overview (Brightspace), Blackboarder, and Studyboard School Sync (Canvas, Brightspace, Blackboard, Moodle into a planner). Each has 0 or 1 ratings.

Edge's ratings are thin across the board: BetterCampus has 25K installs and 10 ratings. A few honest ratings would put canvas++ on par with the top of the store.

## Safari (Mac, iPhone and iPad App Store)

| App                                                                          | Developer       | Platforms         | Rating | Out since  | What it says it does                                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------- | --------------- | ----------------- | ------ | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Glaze: Course Themes & Planner](https://apps.apple.com/us/app/id6821739877) | James Kueller   | Mac, iPhone, iPad | none   | 2026-10-19 | Themes for Canvas, Blackboard Ultra and Moodle: colors, fonts, gradient or animated backgrounds, theme codes. Also a custom dashboard, a "Better To Do" sidebar, a command palette, notes, a focus timer, and an animated companion. In-app purchases. Updated 2026-12-04. |
| [Due This Week - To Do Sidebar](https://apps.apple.com/us/app/id6834720024)  | Samual Frazier  | Mac               | none   | 2026-11-26 | A weekly to-do on the dashboard with progress rings per course in the dashboard colors, custom tasks with weekly repeats, a "missed nothing" streak, an "ungraded" view for teachers. No accounts or tracking.                                                             |
| [Studyboard School Sync](https://apps.apple.com/us/app/id6829675226)         | Connor Pelkmans | Mac, iPhone, iPad | none   | 2026-11-06 | Reads due dates, submissions, grades and feedback from Canvas (and Brightspace, Blackboard, Moodle) into the Studyboard planner website                                                                                                                                    |
| [NurseOS: Nursing Planner](https://apps.apple.com/us/app/id6790085705)       | Marcos Lopez    | Mac, iPhone, iPad | none   | 2026-07-23 | A nursing-school planner whose extension pulls in Canvas work                                                                                                                                                                                                              |

Not in the App Store:

- **BetterCampus:** its site lists Chrome, Edge and Firefox, with Safari "coming" and a waitlist ([bettercampus.com](https://bettercampus.com/)).
- **bettercanvas-safari:** a community port of Better Canvas on GitHub, last pushed 2026-10-15, 0 stars ([repo](https://github.com/JackyTJie/bettercanvas-safari)). Users would have to build it themselves.
- **An extension that renamed itself "Gesso":** App Store reviews mentioned it as "the only one I have found to customize Canvas on Safari". It failed on custom school domains. Its listing (id 6753925473) no longer exists in any of the stores checked.

Canvas apps that aren't Safari extensions turn up in the same searches. They pull from Canvas into their own app: Gradekit (42K ratings, grades and GPA), UniSync, Task Forge, Coursework, Faster, Kronos, Canvas Grades Plus. These compete for the same students but don't change Canvas itself.

## Compared with Chrome

| Chrome leader (users)          | Edge                     | Safari                        |
| ------------------------------ | ------------------------ | ----------------------------- |
| BetterCampus (2M)              | Listed, 25K              | Not yet; waitlist             |
| Tasks for Canvas (1M)          | Not listed               | Not listed                    |
| Canvas Quiz Loader (50K)       | Not listed               | Not listed                    |
| Canvas Dark Mode (50K)         | Not listed               | Not listed                    |
| Canvas GPA Calculator (7K)     | A same-name one, 1.3K    | Not listed                    |
| Canvas Course Downloader (3K)  | Listed, 44               | Not listed                    |
| Small "light and private" ones | Debloated Dashboard (13) | Due This Week (new)           |
| Themes beyond dark mode        | Only BetterCampus        | Glaze (new, wide feature set) |

## What it means for canvas++

1. **List on Edge Add-ons now.** It's free (no developer fee), takes the same Chrome zip, and puts canvas++ in a store where the only Canvas theme extension is BetterCampus. Review takes up to 7 business days. Edge users who already found us in the Chrome Web Store aren't affected. (PLAN.md lists Edge as covered "through Chrome", which is true for installing but not for being found.)
2. **Treat Safari as a later, deliberate step.** It's the one place no big Canvas extension has arrived, and BetterCampus says it's coming, so being early matters there. Against that: $99 a year, an Xcode app wrapper (WXT can build the Safari target, but Apple requires the app), App Store review for each release, and Safari's gaps (no notifications permission, so reminders would be missing; optional host permissions behave differently). iPhone and iPad Safari would also bring canvas++ to phones, which no Chrome extension reaches.
3. **Watch Glaze and Due This Week.** They're tiny today, but they're the two closest to canvas++ in any store. Glaze goes the BetterCampus way (themes plus a dashboard, notes, a timer and a companion, with in-app purchases) across three LMSs, on Safari first. Due This Week has the progress rings and weekly repeats from our To Do backlog, with a "no accounts, no tracking" pitch like ours.
