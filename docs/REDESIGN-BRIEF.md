# Vibes redesign and playback reliability brief

Rework the Flutter app and Angular dashboard into one cohesive private video experience, using the [supplied reference](https://cdn.dribbble.com/userupload/47410709/file/4411566eaa2a04cba908bee513774b3b.png?resize=752x&vertical=center) as the visual direction. Preserve local-folder and authenticated server modes.

## Visual direction

Use soft rose backgrounds, quiet gradients, generous rounded cards, Inter typography, and translucent controls over video. Make video imagery the focus. Introduce a dark capsule navigation bar with a light selected segment. Use the same shapes, colors, spacing, and selection treatment across the app and dashboard. Support light and dark themes, safe areas, keyboard focus, readable labels, and reduced motion.

The app destinations are Watch, Library (the former Explore grid icon), and Settings. Saved remains a collection filter inside Library. Use pill collection filters for All videos, Saved, Favorites, and Continue watching. Give onboarding, discovery, playback, empty states, forms, and settings consistent styling. Adapt layouts to mobile and desktop.

## Saved videos

Add bookmarks independent of likes and downloads. Users can save or unsave from playback and library cards, then browse, search, and play their saved videos. Dashboard bookmarks use the same account-specific server state.

Persist local-folder bookmarks on the device. In server mode, keep failed save/unsave intent in an account- and server-specific device outbox; replay it when the library is opened or refreshed. Serialize writes per video so rapid taps cannot reverse the final choice. Preserve bookmarks through restart and retain existing favorites, notes, and watch progress during database upgrades. Explain that a bookmark does not download the video for offline playback.

## Reliability

Review the complete media path: metadata, authorization, stream URLs, byte ranges, player initialization, buffering, swiping, and disposal. Use resource-scoped media tickets on native and web players, with bounded stream lifetimes that accommodate viewing sessions. Continue checking account and video access for every media request.

Bound initialization and stalled buffering. Make one automatic recovery attempt with a new controller and fresh media authorization, retain playback position when available, then expose manual Retry. Ignore results and events from replaced controllers. Release subscriptions, controllers, and timers. Retry transient metadata/ticket transport failures once; keep state mutations explicit.

Support full, HEAD, suffix, bounded, and open-ended streaming requests, validate numeric ranges, honor If-Range, and return actionable failures for missing or empty files. Drain active requests before closing SQLite on shutdown. A thumbnail failure must not make an entire dashboard page fail.

## Acceptance and review

- Save and unsave work independently of likes and are isolated between accounts and servers.
- Offline bookmark intent survives restart and synchronizes on the next library load.
- Existing database records keep their IDs, favorites, notes, and progress; the additive migration is repeatable and uses the existing backup mechanism.
- Player recovery is bounded, stale callbacks cannot affect a replacement, and users can retry manually.
- Flutter analysis/tests and web build, backend build/tests, and dashboard build/tests pass.
- Review actual authenticated save → Saved → play behavior using isolated fixture data, at desktop and mobile sizes.
- Document remaining device-specific validation. Do not claim that intermittent production failures are fully resolved without production traces and physical-device testing.

## Deployment notes

Deploy the backend with migration `006_saved_videos` before clients that send `saved` state. The migration adds a column and index and uses the existing pre-migration backup flow. Stream tickets remain private and scoped; thumbnails retain their ten-minute lifetime, while stream tickets last between thirty minutes and six hours depending on duration. Saved bookmarks and downloaded files remain separate concepts.

## Implementation validation (2026-12-18)

- Flutter analysis: clean. Unit/widget tests cover outbox persistence, write ordering, stale manifests, account/server isolation, player recovery limits, obsolete-controller callbacks, and Saved at 320 × 568 with 150% text. Web production build passes.
- Backend: TypeScript build and all 38 tests pass on Node 22.24.0, including the Saved migration, partial state updates, media scope, HEAD/If-Range, and invalid ranges.
- Dashboard: production build and all 70 Chrome Headless tests pass, including graceful thumbnail failure and bookmark patching. Bundle and component stylesheet warning budgets still need performance work; builds remain within error budgets.
- Live browser review: authenticated dashboard save → Saved → playback succeeds. Flutter at 390 × 844 successfully signs in, plays, saves, browses Saved with thumbnails, and opens a saved video back into playback, using an isolated SQLite/media fixture. The fixture uses the repository’s existing demo media.
- Remaining release validation: physical Android/iOS playback and long-running, slow-network sessions. No production deployment or production data migration was performed.


## Follow-up layout refinements

The watch frame now uses the same outer top inset as the bottom of the navigation capsule. The hamburger and drawer are removed; sign-out remains available in Settings. Feed categories use one dropdown next to the wordmark. Autoplay changes show a short fullscreen on/off acknowledgement, including a reduced-motion treatment.

Library extends behind its transparent header and floating navigation, with scroll clearance so the final items remain reachable. Android hides the status bar using the native window-insets controller, including after returning from a keyboard or picker; iOS hides it through its launch setting and Flutter overlay configuration. Navigation keeps the platform gesture area accessible.

Fresh installations start Network mode with an empty server input, even when a managed build defines `API_URL`. Only an explicitly stored address is shown on later visits. The native default is empty; existing user-saved server addresses are retained.

Android arm64 debug APK and Flutter web builds pass. Native status-bar appearance still needs a physical-device check. iOS could not be built on this machine because the full Xcode toolchain is unavailable. Build verification exposed low local disk space; only regenerable Android intermediate directories were cleared, retaining APK outputs and source files.
