# Changelog

## Unreleased (next build)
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
