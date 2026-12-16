# Tester links that open the camera

The built-in browsers in LINE, Facebook, Messenger, Instagram and TikTok often can't use the camera. A tester who taps a
shared link inside one of those apps may only see "no permission to open the camera" (owner inbox entry 161, 2026-12-16).
Send links that open in the phone's own browser (Safari on iPhone, Chrome on Android) whenever you can.

## LINE: add `openExternalBrowser=1`

LINE opens a link in the phone's browser when the link has `openExternalBrowser=1` in its query.

- The link has no `?` yet: add `?openExternalBrowser=1`
  `https://anirut77.github.io/lensiq/faceread.html?openExternalBrowser=1`
- The link already has a `?...` part: add `&openExternalBrowser=1` at the end of that part, before any `#...`
  `https://anirut77.github.io/lensiq/faceread.html?lang=en&openExternalBrowser=1`

The page ignores the parameter. It only tells LINE where to open the link, and other browsers do nothing with it.

## Facebook, Messenger, Instagram, TikTok

These apps have no link parameter for this. Tell testers to tap ⋯ (or the share icon) and choose "Open in Safari" or
"Open in Chrome" ("Open in browser" in some apps). You can also send the link by another route, for example as a QR
code they scan with the phone's camera app, or ask them to paste it into Safari or Chrome.

## What the site does by itself

On every camera page (`lensiq-camera.js`, and `lensiq-camhelp.js` on checkout / petread), `lensiq-camguard.js` loads
only when it's needed:

- In an in-app browser, it shows a box before the camera is used: "เปิดในแอปนี้ใช้กล้องไม่ได้ — กด ⋯ แล้วเลือก 'เปิดใน Safari/Chrome'"
  (TH / EN / ZH), with a "copy link" button. In LINE, there's also a button that reloads the page with `openExternalBrowser=1`.
- If the camera is refused, the page's own notice links to "How to allow the camera" (`lensiq-camhelp.js`): iPhone Safari
  (aA > Website Settings > Camera, or Settings > Apps > Safari > Camera), Android Chrome (lock icon > Permissions >
  Camera) and computer steps.
- If no camera is found, the box says so. If another app is using the camera, the box says to close that app and start the
  camera again.

None of this hides the page's own controls, so "upload a photo instead" stays where it is.

## Checklist before sending a tester link

1. Use the `https://` github.io address. The camera needs a secure page.
2. Sending it in LINE? Add `openExternalBrowser=1` as described above.
3. Ask the tester to tap "Allow" when the browser asks for the camera. If they tapped "Don't Allow" earlier, the
   "How to allow the camera" link on the page gives the steps to turn it back on.
