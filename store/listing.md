# Chrome Web Store listing

Text for the developer dashboard, kept here so it changes with the code. The name ("canvas++: Themes, Grades & More for Canvas") and summary come from the manifest, which takes them from `wxt.config.ts` and `package.json`'s `description`. The store shows the summary right above the description, so the description doesn't repeat it.

Store search matches the name and summary but apparently not the description: in November 2026, searching for "Everforest" (a theme named only in the description) didn't find canvas++ among five results, while a word from the summary did. So the words people search for ("Canvas", "themes", "dark mode", "search") go in the name and summary. Both say "Canvas" rather than "Canvas LMS", by choice, so a search for "LMS" may not find it. The name can't be over 45 characters (Firefox Add-ons' limit; Chrome's is 75), and the summary can't be over 132. Keep them natural: Google's policy treats lists of keywords, or one keyword repeated more than five times, as spam.

## Store listing tab

**Category:** Education (under Productivity)

**Language:** English

**Description:**

```
canvas++ makes Canvas easier on the eyes and adds the things students keep wishing it had. There's no account, no paid tier and no tracking: it talks only to your school's Canvas and collects nothing.

THEMES THAT STAY READABLE
• Dark mode made for Canvas, with no white flash between pages. Tables, menus, popups and the editor go dark too, and every theme is checked against real Canvas pages so text stays readable against its background.
• True black for OLED screens, plus Ember, Nord, Rosé Pine, Dracula, Everforest, Deep Sea, Tokyo Night, Oxocarbon, Poimandres and a light Olivia Pink.
• Turn a theme on always, with your computer's dark mode, or from sunset to sunrise.

GRADES
• A grade breakdown on each course's Grades page: every assignment group with its weight, your letter grade, and how far you are from the next one.
• Predict a grade: type a score for any group and see where your total lands, or what the final needs for each letter.
• A tidier Grades table, without the empty columns and buttons you never use.
• Your current grade on each dashboard card.

DUE DATES
• How long is left ("tomorrow", "in 5 hours") beside due dates on assignments and modules, in red on the last day.
• What's due on each dashboard card. Check something off there and Canvas marks it done in your To Do list too.
• Reminders a day and an hour before something's due, unless you've already handed it in.

GETTING AROUND
• Search: press ⌘K on a Mac, or Ctrl+K elsewhere, on any Canvas page to find a course, assignment, page or announcement, including what they say. Work that's late or due soon stands out.
• Your courses and groups in the left sidebar, with what's due in each and the pages you opened last.
• A cleaner To Do list, and switches to hide the school logo, the footer and the SensusAccess button.

Each feature has its own switch in the toolbar button. Search, the Grades page tools and time until due start on; everything else waits for you.

It works right away on any Canvas at *.instructure.com. If your school uses its own address, like canvas.yourschool.edu, open Canvas, click the canvas++ button and choose Enable.

It has no server: it uses your existing Canvas login and never sends your data anywhere else. The source code is open: https://github.com/aretelew/canvas-plus-plus

canvas++ is an independent project and isn't affiliated with or endorsed by Instructure. Canvas is a trademark of Instructure, Inc.
```

## Privacy practices tab

**Single purpose:**

```
canvas++ restyles the Canvas website and adds features to it. It applies themes to Canvas pages, adds a grade breakdown and predictions to a course's Grades page, adds each course's grade and assignments to the dashboard, shows how long is left before due dates, lists the user's courses in the left sidebar, adds a search box for the user's courses, assignments and announcements, and can remind the user of work that's due.
```

**Permission justifications:**

`storage`

```
Saves which canvas++ features the user has turned on.
```

`scripting`

```
Registers the content script on a school's own Canvas address after the user turns canvas++ on for that site. Also checks whether the current tab is a Canvas page when the user opens the popup.
```

`activeTab`

```
When the user opens the popup, checks whether the current tab is a Canvas page, so the popup can offer to turn canvas++ on for that site.
```

`alarms`

```
Wakes the extension when a due date reminder the user turned on is due, so it can show it while Canvas isn't open.
```

`notifications` (optional)

```
Shows due date reminders as notifications. Requested only when the user turns reminders on in the popup, and given back when they turn them off.
```

Host permissions (content script on `https://*.instructure.com/*`, optional `https://*/*`)

```
The content script runs on *.instructure.com, where Canvas is hosted, to restyle pages and add the dashboard and sidebar features. Some schools host Canvas on their own domain, so https://*/* is optional. canvas++ requests it for one site at a time (for example https://canvas.yourschool.edu/*) when the user clicks Enable in the popup, and the user can remove a site from the settings in the popup.
```

**Remote code:** No, I am not using remote code.

**Data usage:** check "Website content", "Web history" and "Personally identifiable information". Google counts data handled on the device, not just data sent off it. canvas++ reads course names, grades and assignments from Canvas to show them on the dashboard, and with the left sidebar on it also reads the user's page history in Canvas and keeps their name with its saved list, so people sharing a computer don't see each other's. With search on, it keeps the same kind of list for the search box, including the text of announcements, assignment descriptions and module pages (see [PRIVACY.md](../PRIVACY.md)). It reads no emails, and nothing leaves the device.

**Certifications:** check all three (no selling data, no use unrelated to the single purpose, no use for creditworthiness or lending).

**Privacy policy URL:** https://github.com/aretelew/canvas-plus-plus/blob/main/PRIVACY.md

## Graphics

- Icon: `public/icon/128.png`, uploaded with the zip.
- Small promo tile (required): `store/promo-tile.png`, 440×280.
- Marquee (optional): `store/marquee.png`, 1400×560.
- Screenshots: the five 1280×800 images in `store/screenshots/`, in file order.

`npm run store-images` renders all of them from the recorded dashboard with made-up courses, grades and assignments; look each one over for real data before uploading.

## Distribution

Start with **Unlisted** visibility and deferred publishing, then switch to Public once it's been tried.
