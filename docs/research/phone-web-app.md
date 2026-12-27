# What an installed web app can do on a phone

Research for [issue 140](https://github.com/Falo04/Taverna/issues/140), checked on 2026-12-27.

Current versions: Safari on iOS 27.3 (2026-12-14) and Chrome for Android 159 (2026-12-08), from [MDN browser-compat-data 8.1.14][bcd] ("BCD" below).

Each claim carries one of these marks:

- **[Documented]**: a spec, vendor documentation, release notes or BCD says so.
- **[Source]**: read from the WebKit or Chromium `main` branch on 2026-12-27. A strong hint, but `main` is not exactly what is on the phone.
- **[Inferred]**: our conclusion from the above.
- **[Test]**: not settled by any source found. Needs a real phone; collected in [the test list](#test-on-a-real-phone).

Nothing here was run on a phone.

## Summary

| Question | iOS Safari, browser | iOS, installed | Android Chrome, browser | Android, installed |
| --- | --- | --- | --- | --- |
| Keep the screen on | Yes | Yes, since iOS 18.4 | Yes | Yes |
| Alert from a timer, page visible | Sound; no vibration | Sound; no vibration | Sound and vibration | Sound and vibration |
| Alert from a timer, locked or in background, no push | No | No | Not reliable | Not reliable |
| Same, with web push from our server | No | Yes | Yes, may be delayed | Yes, may be delayed |
| Fullscreen for a page | No on iPhone | No on iPhone; standalone already hides the browser bars | Yes | Yes |
| Shopping list readable offline | Yes, but wiped after 7 days of Safari use without a visit | Yes | Yes | Yes |
| Websocket after waking up | Assume dead, reconnect | Assume dead, reconnect | Assume dead, reconnect | Assume dead, reconnect |
| Take or pick a photo | Yes | Yes | Yes | Yes |
| Photo format | JPEG if `accept` names JPEG and not `image/*` | Same | Camera: JPEG expected; picked file: unchanged | Same |

### Recommendation

1. **Cook mode holds a screen wake lock** and takes it again whenever the page becomes visible. Start it from a tap. Do not use fullscreen; the installed app is close enough.
2. **Timers are promised only while cook mode is on the screen.** The wake lock is what makes them work. Store the end time, not a countdown, and on return show "finished 3 min ago". Say so in the interface. Leave push out of the first version: it needs a backend scheduler, VAPID keys, internet access from the server, and on iPhone an installed app.
3. **Offline shopping list: both, with one job each.** A service worker (`vite-plugin-pwa`) stores the app's own files. A persisted TanStack Query cache stores the shopping list and the logged-in account. The service worker does not cache `/api`.
4. **Fix `throwOnError: true` first.** Today a failed background refetch replaces data that is already on the screen with the error page. Offline reading cannot work before that changes.
5. **Ticking off while offline must fail visibly.** By default TanStack Query queues the mutation and sends it later, which is the offline sync the map rules out.
6. **Reconnect the websocket when the page becomes visible**, without trusting its reported state.
7. **Photo: `<input type="file" accept="image/jpeg,image/png,image/webp">`** without `capture`. The server still checks the real content and rejects or converts HEIC.

Nothing found contradicts what the [map](https://github.com/Falo04/Taverna/issues/138) settles. Two points need care: the readable-offline list works only with items 3 and 4, and detected cook mode timers cannot be promised to ring on a locked phone.

The service worker and the wake lock need HTTPS (or `localhost`). An installation opened over plain `http://` on the home network gets neither.

## 1. Screen wake lock

**Support.** iOS Safari since 16.4, installed iOS apps only since 18.4, Chrome Android since 84. [Documented] ([BCD][bcd], [Safari 18.4 notes][s184], [WebKit bug 254545][b254545])

**When it is lost.** The same on both platforms:

- The page is hidden: another tab, another app, or the user locks the phone. The lock is released and does not come back alone. [Documented] ([spec][wl], [Chrome docs][cwl])
- The page is left or reloaded. [Documented] ([spec][wl])
- The browser may release it at any time, for example with a low battery or in power saving mode. [Documented] ([spec][wl])

The sentinel fires `release` in each case. The usual pattern is to request again on `visibilitychange` when the page is visible. [Documented] ([Chrome docs][cwl], [MDN][mdnwl])

**iOS needs a tap.** WebKit refuses the first request without a recent user gesture, then remembers the approval for that page. Requesting again on `visibilitychange` therefore works, but opening or reloading a cook mode URL directly may not. [Source] ([WakeLock.cpp][wkwl])

**For cook mode.** Request on the "start cooking" tap. If the request fails, show a small "keep screen on" button and keep cooking possible. Release on leaving. Whether Low Power Mode on iOS refuses the lock is not documented. [Test]

## 2. Timers and alerts

### While the page is visible

- JavaScript timers run normally. In Chrome a visible page gets only minimal throttling. [Documented] ([Chrome 88 timer throttling][thr])
- **Sound** works on both. Unlock audio in the tap that starts the timer or cook mode. A Web Audio context has the `ambient` type by default and a media element has `playback`. [Documented] ([Audio Session][aud]) `ambient` on iOS is silenced by the ring/silent switch, `playback` is not. [Documented for native apps] ([Apple, ambient][ambient], [Apple, playback][playback]) Whether a web timer follows that, and whether it stops music that is already playing: [Test]. Safari has `navigator.audioSession` since 16.4 to choose the type; Chrome does not. [Documented] ([BCD][bcd])
- **Vibration**: Chrome Android yes, after the user has interacted with the page. iOS Safari has no Vibration API at all. [Documented] ([BCD][bcd], [spec][vib])

### Locked or in the background, without push

| Way | iOS | Android Chrome |
| --- | --- | --- |
| JavaScript timer | Stops. iOS may suspend an app soon after it goes to the background, and then none of its code runs. [Documented] ([Apple TN2277][tn]) | Slowed to checks once a second [Documented] ([throttling][thr]), then the page is frozen. The delay in the source is 1 minute without audio. [Source] ([features.cc][crf], [page scheduler][crs]) A frozen page runs no timers. [Documented] ([page lifecycle][lc]) |
| Vibration | Not available | Refused when the page is hidden, and a running pattern is stopped. [Documented] ([spec][vib]) |
| Web Audio, scheduled ahead | Interrupted in the background. [Source] ([MediaSessionManagerIOS.mm][wkms]) | A silent page counts as silent and is frozen. [Documented] for throttling ([throttling][thr]), [Source] for freezing |
| Local notification | Only installed, and only from running code. [Documented] ([BCD][bcd]) | Same limit: something must run at that moment |
| Scheduled notification (`showTrigger`) | Does not exist | Google ended its development. [Documented] ([Notification Triggers][nt]) |
| Timer inside the service worker | No. The browser may stop a service worker that has no event to handle. [Documented] ([spec][sw]) | Same |

So there is **no reliable way without push**. A one-minute timer may ring on a hidden Android tab; that is luck, not a feature. [Inferred]

One workaround exists on paper: play an audio file as long as the timer, silent with an alarm at the end, in an `<audio>` element. Installed iOS apps can keep playing audio in the background since iOS 15.4. [Documented] ([WebKit bug 198277][b198277]) It would probably interrupt the user's music, show up as a media player on the lock screen and use battery, and it can be killed. Not recommended; [Test] before anyone relies on it.

### With push

- **iOS**: only for an app on the Home Screen, permission asked in response to a tap. Shown on the lock screen like any app's notification. No Apple developer account needed. Every push must show a notification. [Documented] ([Web Push on iOS][push], [Declarative Web Push][dpush])
- **Android**: in the browser and installed. Google's own documentation says power saving such as Doze can delay a push. [Documented] ([Notification Triggers][nt])
- **No extra push server to run, but our server must send.** The browser vendors run the push services; the webserver has to store subscriptions, keep the timers, and reach those services over the internet (`*.push.apple.com` for iOS). [Documented] ([Web Push on iOS][push])

If push is wanted later, the backend needs: subscribe and unsubscribe endpoints, a VAPID key pair, a stored timer (end time, label, person) with create and cancel, and a scheduler that sends at the right moment.

## 3. Fullscreen

- **iPhone: no.** `requestFullscreen()` exists on iPad only. [Documented] ([BCD][bcd]) A WebKit commit from 2026-12-17 still says "iPhone does not expose the Fullscreen API". [Source] ([commit][fsc])
- **iPad: yes**, with an overlay button that cannot be hidden, and a downward swipe leaves fullscreen. [Documented] ([BCD][bcd])
- **Android Chrome: yes**, from a user gesture. [Documented] ([BCD][bcd], [spec][fs])
- **Manifest `display: "fullscreen"`**: works on Android, not on iOS. [Documented] ([BCD][bcd]) Unsupported values fall back to `standalone`. [Documented] ([MDN][display])

The manifest already has `display: "standalone"`, which removes the browser bars on both when installed. Keep it, and do not add a fullscreen button: it would be missing on iPhones and gains only the status bar elsewhere.

## 4. Shopping list offline

### Why one mechanism is not enough

- A **persisted query cache alone** fails on a cold start: without a service worker the browser cannot load `index.html` and the JavaScript that would read the cache. It helps only while the page is still in memory. [Inferred]
- A **service worker alone** can work, by caching the `/api` responses "network first". TanStack Query has `networkMode: 'offlineFirst'` for this. [Documented] ([network mode][net]) Its weak spot is the shop with one bar of signal: the page waits for the network or a timeout before showing anything, and a timeout can return an old list right after a tick. It also hides from the app how old the data is. [Inferred]
- **Both**: the service worker makes the app start, the persisted cache shows the last list at once and refetches behind it, and `dataUpdatedAt` gives an honest "as of 14:02". The API data has one owner.

### Service worker

`vite-plugin-pwa` 2.0.0 accepts Vite 8, which the frontend uses. [Documented] ([npm][vpwa-npm]) What to configure:

- `manifest: false`, since `public/manifest.webmanifest` exists. [Documented] ([Vite PWA][vman])
- `globPatterns` must be extended: only `js`, `css` and `html` are stored by default. [Documented] ([precache][vpre]) Taverna also needs `json` (the translations in `public/locales` are loaded over HTTP), `woff2` and the icons.
- `navigateFallback: "index.html"` with a `navigateFallbackDenylist` for `/api` and `/docs`, so that the login redirect and the API documentation reach the server. [Documented] option ([workbox-build][wb])
- No `runtimeCaching` for `/api`.
- An update strategy. `autoUpdate` can reload open pages, which would interrupt cooking; prefer `prompt`. Vite PWA warns that changing from `autoUpdate` to `prompt` later is painful. [Documented] ([auto update][vauto])
- nginx should serve `/sw.js` and `index.html` without long caching. [Documented] ([Vite PWA, nginx][vnginx]) `data/nginx/nginx.conf` sets no cache header for static files today.

### Persisted cache

Use `PersistQueryClientProvider` with an async persister on IndexedDB, and the `shouldDehydrateQuery` option to store only the shopping list and the account.

- `maxAge` is 24 hours by default, so yesterday's list would be thrown away. Raise it, for example to 14 days, and set `gcTime` at least as high; the limit for `gcTime` is about 24 days. [Documented] ([persistQueryClient][persist])
- Set `buster` to a data version, so that a changed response shape drops old entries. [Documented] ([persistQueryClient][persist])
- The router's `beforeLoad` runs outside React, so the provider does not hold it back. The restore must finish before the router starts. [Inferred]
- Clear the stored cache on logout and when another account logs in. [Inferred]

### What must change in today's frontend

| Today | Offline effect | Change |
| --- | --- | --- |
| `throwOnError: true` for all queries (`query-client.ts`) | TanStack Query throws a failed refetch even when it has data, so the list turns into the error page. [Source] ([errorBoundaryUtils.ts][tqerr]) | Use a function: throw redirects, and throw other errors only when there is no data |
| `_app.tsx` waits for `getMe` in `beforeLoad` | A stale account is fetched again, fails, and nothing renders | Accept the stored account there (`staleTime: "static"`); `useGetMe` in the layout still checks it and redirects on a 401 |
| The app frame loads all recipes and tags for the quick search | Not stored, so they throw | Do not let these two queries throw |
| Mutations use the default `networkMode: "online"` | When offline is detected, a tick is paused and sent later. [Documented] ([network mode][net]) | `networkMode: "always"` for ticking, and disable the boxes while disconnected |

TanStack Query assumes it is online at start and only listens for `online` and `offline` events. [Source] ([onlineManager.ts][tqon]) `navigator.onLine` is also true on a network without internet. [Documented] ([MDN][online]) Use the websocket state as the "can I tick" signal, not `onLine`.

### How long the data stays

- **Safari in the browser** deletes script-written storage, including service workers, after seven days of Safari use without interaction with the site. [Documented] ([WebKit, ITP][itp])
- **Installed on iOS** the app has its own day counter, which each use resets; WebKit does not expect its data to be deleted. [Documented] ([WebKit, ITP][itp])
- **Chrome Android** has no such rule; data goes only when storage runs low. [Documented] ([MDN][mdnstor])
- Call `navigator.storage.persist()`. WebKit decides by hints such as being a Home Screen app, Chrome by how important the site is; neither shows a prompt. [Documented] ([WebKit storage][stor], [web.dev][perscr])

The page must have been opened online once in that browser or installed app.

### Websocket after the phone wakes up

- **iOS**: a suspended app runs no code, and the system may take back its sockets. An app must be ready for errors on return. [Documented] ([Apple TN2277][tn])
- **Android**: a frozen page does not handle events. Chrome advises closing websockets before that. [Documented] ([page lifecycle][lc])
- **Our server** pings every 10 seconds and closes the connection 60 seconds after the last pong (`webserver/src/http/handler/websockets/handler.rs`). After more than a minute asleep, the connection is gone on the server side.
- **Our client** redials at once when it gets a close event, and every 10 seconds after a failed attempt. It does nothing when the page becomes visible. Whether and how quickly the close event arrives after waking is not documented. [Test] Pings are invisible to JavaScript, so the client cannot notice a dead connection by itself.

Change in the frontend: on `visibilitychange` to visible, call `WS.connect()`, which already replaces an open socket. `state.connected` then refetches all queries, so missed changes are loaded. That needs the `throwOnError` change too. No backend change is required.

## 5. Photos

**Taking or picking.** A file input with an image `accept` offers the photo library, the camera and files on iOS. [Source] ([WKFileUploadPanel.mm][wkup]) Chrome Android offers camera and picker as well. [Source] ([SelectFileDialog.java][crsfd]) `capture` asks for the camera directly ([MDN][capture], [Documented]), which would take away the choice of an existing photo, so leave it out. [Inferred]

**Format on iOS**

- **From the library**: with `accept="image/*"` or no `accept`, WebKit no longer converts, so iPhone photos can arrive as HEIC. With a list that names types and leaves out HEIC, they are converted to JPEG. [Documented] ([WebKit bug 267277][b267277])
- `image/*` anywhere in the list switches the conversion off, even next to `image/jpeg`. [Documented] ([WebKit bug 273444][b273444]) and still so in the current code [Source] ([WKFileUploadPanel.mm][wkup]). Do not name `image/heic` either: Safari used to convert PNG and JPEG to HEIC then. [Documented] ([WebKit bug 303803][b303803])
- **From the camera**: the photo is written as a JPEG named `image.jpg`; a comment in the code says camera photos always take this path. [Source] ([WKFileUploadPanel.mm][wkup])
- **From the Files app**: Safari 27 fixed HEIC files being "incorrectly converted to JPEG when uploaded via drag-and-drop or file input". [Documented] ([Safari 27 notes][s27]) What happens there with our `accept` list: [Test].

**Format on Android**

- **From the camera**: Chrome gives the camera app a `.jpg` file to write to. [Source] ([SelectFileDialog.java][crsfd]) The content depends on the camera app: JPEG expected, [Test].
- **From the gallery**: no conversion was found in Chrome's source. Phones set to HEIF hold HEIC files; Chrome passes the accepted types to the picker, so these photos may be missing from it rather than converted. [Inferred] [Test]
- Chrome's list of displayable image types has no HEIC. [Source] ([mime_util.cc][crmime]) A stored HEIC file would be a broken image for Android users.

**What the backend should do**: accept JPEG, PNG and WebP; decide by the file content, not by its name or the sent type; answer HEIC with a clear error, or convert it. Phone photos are large, so produce a smaller version on upload. nginx currently allows 50 MB for `/api`. Applying the EXIF rotation and removing the location data is also worth deciding there.

## Test on a real phone

One iPhone on iOS 27 and one Android phone, in the browser and installed, over HTTPS.

1. Wake lock stays on for 15 minutes; again with Low Power Mode or battery saver; comes back after switching apps.
2. iOS: opening a cook mode URL directly, without a tap: is the lock refused?
3. Timer sound with the ring/silent switch on silent, and with music playing. Compare Web Audio and `<audio>`.
4. Timers of 1, 5 and 20 minutes with the phone locked. Expected: no alert, correct "finished ... ago" on return.
5. Shopping list: open online, close the app, airplane mode, start again. Repeat with Wi-Fi that has no internet, and after more than 24 hours.
6. Tick an item in airplane mode: it must fail at once and not be sent later.
7. Lock for 10 seconds, 2 minutes and 30 minutes: when does the websocket report its close, and is the list current after unlocking?
8. Upload with the recommended `accept`: iPhone library HEIC, iPhone camera, HEIC from Files, Android camera, Android HEIF gallery photo. Record type, name, size and rotation.

[bcd]: https://unpkg.com/@mdn/browser-compat-data@8.1.14/data.json
[s184]: https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes
[s27]: https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes
[b254545]: https://bugs.webkit.org/show_bug.cgi?id=254545
[b198277]: https://bugs.webkit.org/show_bug.cgi?id=198277
[b267277]: https://bugs.webkit.org/show_bug.cgi?id=267277
[b273444]: https://bugs.webkit.org/show_bug.cgi?id=273444
[b303803]: https://bugs.webkit.org/show_bug.cgi?id=303803
[wl]: https://www.w3.org/TR/screen-wake-lock/
[cwl]: https://developer.chrome.com/docs/capabilities/web-apis/wake-lock
[mdnwl]: https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API
[wkwl]: https://github.com/WebKit/WebKit/blob/6236413a5f1580721241d1cd900a7ef0df9b898f/Source/WebCore/Modules/screen-wake-lock/WakeLock.cpp
[wkms]: https://github.com/WebKit/WebKit/blob/6236413a5f1580721241d1cd900a7ef0df9b898f/Source/WebCore/platform/audio/ios/MediaSessionManagerIOS.mm
[wkup]: https://github.com/WebKit/WebKit/blob/6236413a5f1580721241d1cd900a7ef0df9b898f/Source/WebKit/UIProcess/ios/forms/WKFileUploadPanel.mm
[fsc]: https://github.com/WebKit/WebKit/commit/fdae9602898a
[thr]: https://developer.chrome.com/blog/timer-throttling-in-chrome-88
[lc]: https://developer.chrome.com/docs/web-platform/page-lifecycle-api
[nt]: https://developer.chrome.com/docs/web-platform/notification-triggers
[crf]: https://github.com/chromium/chromium/blob/main/third_party/blink/common/features.cc
[crs]: https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/platform/scheduler/main_thread/page_scheduler_impl.cc
[crsfd]: https://github.com/chromium/chromium/blob/main/ui/android/java/src/org/chromium/ui/base/SelectFileDialog.java
[crmime]: https://github.com/chromium/chromium/blob/main/third_party/blink/common/mime_util/mime_util.cc
[aud]: https://www.w3.org/TR/audio-session/
[ambient]: https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/ambient
[playback]: https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback
[vib]: https://www.w3.org/TR/vibration/
[sw]: https://www.w3.org/TR/service-workers/#service-worker-lifetime
[tn]: https://developer.apple.com/library/archive/technotes/tn2277/_index.html
[push]: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
[dpush]: https://webkit.org/blog/16535/meet-declarative-web-push/
[fs]: https://fullscreen.spec.whatwg.org/
[display]: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/display
[net]: https://tanstack.com/query/latest/docs/framework/react/guides/network-mode
[persist]: https://tanstack.com/query/latest/docs/framework/react/plugins/persistQueryClient
[tqerr]: https://github.com/TanStack/query/blob/main/packages/react-query/src/errorBoundaryUtils.ts
[tqon]: https://github.com/TanStack/query/blob/main/packages/query-core/src/onlineManager.ts
[vpwa-npm]: https://registry.npmjs.org/vite-plugin-pwa
[vman]: https://vite-pwa-org.netlify.app/guide/pwa-minimal-requirements.html
[vpre]: https://vite-pwa-org.netlify.app/guide/service-worker-precache.html
[vauto]: https://vite-pwa-org.netlify.app/guide/auto-update.html
[vnginx]: https://vite-pwa-org.netlify.app/deployment/nginx.html
[wb]: https://developer.chrome.com/docs/workbox/modules/workbox-build
[itp]: https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
[stor]: https://webkit.org/blog/14403/updates-to-storage-policy/
[perscr]: https://web.dev/articles/persistent-storage
[mdnstor]: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
[online]: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine
[capture]: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/capture
