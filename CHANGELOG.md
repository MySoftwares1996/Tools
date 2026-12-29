# Changelog

## Unreleased: UI v40 and app changes for build-30 (work in progress, found by testing on an Android emulator)
- **Safer storage (needs build-30):** saved files are forced onto the disk before replacing the old one, and the previous version is kept, so a sudden power loss can no longer leave the vault, notes, dates or IDs empty. Restoring works even when a current file is damaged. Photos are never cleaned up against an unreadable ID list.
- If the vault cannot be read, the list says so and offers Restore, instead of "Nothing here yet".
- Forms share one layout: a close button, one full-width button, and the keyboard's Next / Enter key moves on and saves. Month and ID type are chosen inside the app; the ID expiry date shows "Choose a date".
- Notification permission is asked only after saving a date with reminders.
- Readable letter circles in every colour; matching titles and rows on Security and Backup, which now counts notes, dates and IDs too.
- **App (needs build-30):** system bars, opening screen and system popups follow the theme chosen in Tools; keyboards are told not to learn what is typed; a missed birthday says "turned".
- Known, still being checked: on the emulator, reloading the page once left a blank screen because the files were only partly read. Not yet known whether a real phone is affected.

## Earlier (UI v31 to v39, build-28 and build-29)
- Fixed (UI v39): the tab bar and + no longer cover the results while the keyboard is open; the Settings tab name fits with larger text; messages use the full width; Cancel beside Search is not cut; switching vibration on is felt at once; the vault draws its first screen faster.
- **Calm and simple (UI v38):** warmer colours, rounder cards, more room, a floating tab bar and a round + button that steps aside while scrolling.
  - Vault: starred logins on top for quick copying; one button per row; Star, Edit and Open inside the opened row (which stays open after starring); filters and sorting behind a button next to Search.
  - Add login: three fields with a strong password suggested; the rest under More options. A bank PIN is never suggested unless asked for.
  - Notes in two coloured columns; Dates with a countdown ring and no repeated entry; IDs as wallet cards with the one to renew first; one big Scan button, with Rename, Share and Delete in a menu (Delete now always asks).
  - Settings on one page showing the current choice; Back returns to the same place on it.
  - Vibration: a confirming buzz after saving or copying, a firmer one when something is missing or deleted. A soft fade after unlocking.
- Fixed: the red number no longer covers the word Dates; dates and ID rows no longer slide sideways to an empty space.
- **One-tap copy (UI v37):** every vault row has a copy button for its password or PIN, with a short tick; Edit moved inside the opened row.
- **Smoother and softer (UI v36):** sheets slide away instead of vanishing and follow the finger when pulled down (the unsaved-changes warning is kept); screens slide forward and back; the tab pill really grows from the old tab; rows glide after delete, star, sort, filter and search; softer corners and shadows; no live blur behind sheets.
- Fixed: changing a setting rebuilt the screen and jumped to the top; opening a screen while scrolled down visibly glided; the sheet handle did not follow the finger.
- Faster vault: first rows are drawn at once and the rest follow; the security check is computed once per change. `tests/perf/motion.js` measures it.
- **iOS button model:** filled, tinted, gray and plain capsule buttons with a spring press; capsule chips, segmented controls, round icon buttons and a capsule Add button.
- **Backup password minimum is 8 characters** (was 10 plus strength rule); the meter now only advises.
- **One backup password:** saved encrypted on the phone and used for manual and automatic backups (no repeated prompts); change it on the Backup screen. Needs the next APK for the native part; the screen hides the card on older builds.
- **Expanding-pill tab bar:** icons only, the selected tab opens into a pill with its name.
- **Settings tab** in the bottom bar: Lock now, Settings, Security check, Backup & restore and Check for updates moved there from the ⋯ menu, which is removed.

## UI v30 + build-27
- **New look: Modern Professional** (style C chosen by the owner): indigo accent, compact 10 px corners, solid cards, full-width tab bar, no glass blur. Light and dark themes retuned; contrast tests pass.
- **New launcher icon** (Liquid Glass shield, themed-icon version for Android 13+).
- **Large-data fixes:** the v28 `:has()` rule made big lists slow (4,000 logins took 22 s to draw; now 0.7 s). Lists show 150 rows with "Show more". Search waits a moment on big vaults. Form fields have the same length limits as the app.
- **Tests:** 100,000-login stress test in CI, 100,000-entry storage round-trip unit test, guard against slow selectors.

## Interface update v28
- **Notes:** separate rounded cards, Pinned / Notes sections, pin icon, "Today / Yesterday" dates and word count.
- **Dates:** "Next up" countdown card at the top, calendar-style date badges.
- **IDs:** "expiring soon" banner, chevron rows, SVG icons in the detail sheet.
- **Scan:** two big tiles (Scan document, QR / barcode), cleaner saved-scan rows with icon buttons.

## Interface update v27 (released)
- **More iOS details:** SF-style line icons instead of font glyphs (star, pencil, copy, eye, arrow), real on/off switches (vibration, block screenshots, widget names), segmented controls for 2–3 choices (theme, Website/Banking), tinted icon tiles on settings headings, search with an animated Cancel button.
- **Row gestures in the vault:** swipe a row left for Star / Delete; long-press for a quick-actions sheet (copy, open, favourite, edit, delete) in the iOS action-sheet style.
- Fixed: the filter row's Sort chip overlapped the scrolled chips; swipe buttons could show at the row edge.
- Tests: switches, tiles, segmented controls, search Cancel, long-press and swipe gestures.

## build-26
- iOS "Liquid Glass" redesign of every screen, softer motion, gentle vibration setting, reminder-time and vibration buttons show the chosen value immediately.

## Previous
- **iOS "Liquid Glass" redesign of every screen:** large titles that collapse into a blurred glass title bar, translucent floating tab bar with a sliding highlight, glass back/menu buttons, grouped inset lists with hairline separators (vault, notes, dates, IDs, scans), capsule buttons and chips, softer sheets and menus with spring animation, iOS-style colours (blue by default, five accents) in light and dark.
- **Softer motion:** shared easing curves, content that eases in on every screen, no flicker when switching tabs, shimmer placeholders while scan pages load, springy toasts and presses (all disabled with the system "reduce motion" setting).
- **Gentle vibration** on taps, save and delete (new Settings switch; needs the new app build).
- Fixed: the reminder-time (and new vibration) buttons now show the chosen value right after tapping.
- Tests: tab-bar highlight, collapsing title bar and vibration setting.

- **Reminders:** days skipped while the phone was off or notifications were blocked are caught up (up to 7 days, labelled "Missed"); errors in the daily check are written to the error log; the reminder time is now a setting (7 am – 8 pm) and rescheduling follows it.
- **Security:** every bridge method now checks that the vault is unlocked (a test fails if a new method forgets); error log, scan pages, settings, folder/restore pickers, QR scan and external links are locked while the vault is locked.
- **Accessibility:** icon-only buttons are labelled for screen readers (also after the list redraws), the password-length slider and generator toggles have names, page arrows in the scan editor are labelled, and text contrast meets WCAG AA in both themes.
- **Tests:** reminder date logic unit tests; layout checks (300/320/390 px) and accessibility checks on every screen.

## build-24
- Signed interface updates (verified against the app's own signing key), unit and browser test suites in CI, stronger backup passwords, tighter auto-fill site matching, visible update errors.

## build-23
- Text recognition for saved scans, remove and reorder pages in the scan editor.

## build-22
- New interface design; desktop-mode client hints.

## build-21
- Grace period before auto-lock when returning from scanner/camera/pickers, scans in backups, sorting and counts in the vault, unsaved-changes guard.

## Registers (open items)
**Bug register:** B5 desktop mode on some sites (needs site name and the width shown in the browser bar).
**Enhancement register:** E1 search inside scans (needs a stored-text format and migration plan).
**Innovation backlog:** Android auto-fill service; renewal timeline; security trend dashboard.
**Technical debt:** toolchain versions (AGP 8.5.2, targetSdk 34, biometric 1.1.0); lint for release builds is switched off; `MainActivity` and `app.js` are large; stored files carry no format version.
