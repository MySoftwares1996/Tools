# Tools
Native Android password vault (Kotlin + Jetpack Compose).

- **Website / portal**: app name, portal link, username, password
- **Mobile banking**: banking name, login PIN
- AES-256-GCM encryption (Android Keystore), fingerprint/screen-lock unlock, screenshots blocked, auto-lock after 30 s
- **Over-the-air updates**: every push to `main` builds a signed APK and publishes a GitHub Release (`build-N`). The app checks on open (menu → *Check for updates*) and installs it over the old version.

Updates need public Releases and every build signed with the same key. Add repo secrets: `KEYSTORE_BASE64` (`base64 -w0 tools.jks`), `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`. Create the key once: `keytool -genkeypair -keystore tools.jks -alias tools -keyalg RSA -keysize 2048 -validity 36500`. Keep it safe; losing it forces a reinstall.
