# Route Planner Android app

A thin Trusted Web Activity (made with Bubblewrap 1.28.1's project template) that opens
https://app.eandccourier.ca/routeplanner/ full screen in Chrome. Because it shows the live
website, every change merged to `main` reaches the phone the next time the app opens (see
`../sw.js`). The APK itself only needs rebuilding when something in this folder changes.

- Install / newest APK: https://github.com/ogpoopdogg/routeplanner/releases/latest/download/RoutePlanner.apk
- Built by `.github/workflows/android-apk.yml` (push to `main` touching `android/**`, or run it by hand).
- Signing key: repository secrets `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD`, alias `routeplanner`.
  Never commit the key. Its SHA-256 fingerprint is in
  `ogpoopdogg.github.io/.well-known/assetlinks.json`; if the key changes, update that file
  and the fingerprint check in the workflow, or the app shows a browser address bar.
- Package id: `ca.eandccourier.routeplanner`.
- The page is rendered by Chrome itself ("in exactly the same way as a user would see it in
  their browser", https://developer.chrome.com/docs/android/trusted-web-activity), so the mic's
  speech recognition, location, Firebase sign-in and saved data behave as in Chrome. A plain
  Android WebView wrapper was not used because speech recognition support there is unreliable
  and could not be confirmed.
