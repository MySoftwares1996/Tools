# Tools
Native Android password vault (Kotlin + Jetpack Compose).

- **Website / portal**: app name, portal link, username, password
- **Mobile banking**: banking name, login PIN
- AES-256-GCM encryption (Android Keystore), fingerprint/screen-lock unlock, auto-lock after 30 s
- **Over-the-air updates**: every push to `main` builds a signed APK and publishes a GitHub Release (`build-N`). The app checks on open (menu → *Check for updates*) and installs it over the old version.

Updates need public Releases and every build signed with the same key. Add repo secrets: `KEYSTORE_BASE64` (`base64 -w0 tools.jks`), `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`. Create the key once: `keytool -genkeypair -keystore tools.jks -alias tools -keyalg RSA -keysize 2048 -validity 36500`. Keep it safe; losing it forces a reinstall.

## Security of updates

- **APK updates** come from GitHub Releases and are signed with the release key; Android refuses an APK signed with any other key.
- **Screen (UI) updates** are checked too: the workflow `Sign UI` hashes the files in `app/src/main/assets/ui` (`ui.sum`) and signs that list with the same release key (`ui.sig`). The app trusts only its own signing certificate, so it installs a downloaded screen update only if the signature verifies and every file matches its signed hash. A file changed on GitHub without the key is rejected. After pushing UI changes to `main`, allow about a minute for the signature commit before the app can take the update.
- The signing key lives only in GitHub Actions secrets. Anyone who can change workflows on `main` could sign with it, so keep branch protection on and limit who can push.

## Tests

- `gradle :app:testDebugUnitTest` – signature and hash verification (`UiVerify`).
- `cd tests && npm install && npx playwright install chromium && npm test` – browser tests of the web UI with a mock of the Android bridge (button sweep, vault, scan editor, text recognition, TOTP vector, bridge/handler cross-checks).
- CI runs both on every push to a branch other than `main`.
