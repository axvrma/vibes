# Dashboard review and rework

## Findings and changes

| Finding | Result |
| --- | --- |
| The sign-in component shrank to a narrow column inside two centering containers. | Full-width route host and a bounded, responsive sign-in layout; clear validation and server-connection errors. |
| Sidebar CSS switched at a different breakpoint from the device observer. | One 1024px navigation breakpoint; off-canvas drawer with backdrop, focus containment, Escape dismissal, and inert background. |
| Overview was a dense inline template with six equally weighted metrics. | Separate template/styles, four primary metrics, source distribution, recent additions, scan results, and working collection shortcuts. All values come from the API. |
| Brand tokens mixed cinematic surfaces with default component styling. | Neutral dark surfaces, rose actions, restrained violet accents, consistent borders, typography, spacing, and shared metric cards. Light mode uses the existing light brand palette. |
| Phone video controls overflowed, duplicated search, and omitted details. | Wrapping filters, one search field, responsive cards/list actions, accessible playback buttons, details on mobile, and wrapping pagination. |
| Tags/categories used clickable containers and unassociated form labels. | Separate keyboard-operable edit/delete buttons, selected states, named controls, and bounded lists on phones. |
| Analytics silently hid request failures and buried its title. | Clear page hierarchy, accurate metric labels, and a visible retry state. |
| PWA plumbing existed, but starter Angular launcher icons and install/update/offline UX remained. | Branded and maskable icons, scoped manifest identity/shortcuts, local fonts, precached shell assets, browser-triggered install, offline notices, and explicit update/recovery reload controls. |

## Verification

Validation used a disposable SQLite database and generated test media under `/tmp/vibes-dashboard-review`, connected to the real local API. No production data, accounts, media, or deployment was changed. The sample titles in screenshots are local test records, not built-in dashboard content.

- **68 ChromeHeadless tests passed**, including the existing suite and new overview/source-distribution, pending-request cleanup, mobile navigation, connectivity, installation, and update/recovery tests.
- Production build passed at both the origin root and `/dashboard/` deployment prefix.
- Browser review covered **1440px desktop**, **768px tablet**, and **390px / 320px phone** layouts. Overview, videos, libraries, settings, category/tag editors, analytics, and users were inspected; the tested phone pages had no horizontal page overflow. Wide user tables scroll within their own container.
- Real sign-in, video search, details, actual MP4 playback, overview upload shortcut, library configuration, library scan feedback, and light-theme switching were exercised through the UI.
- Chrome recognized the production manifest and displayed its native install prompt. Installation itself was cancelled; no desktop app was installed.
- A new production build triggered the actual update notice; its explicit reload action successfully loaded the new version.
- The running Angular worker's diagnostic page reported **NORMAL** with an active manifest and clients.
- With the production preview server stopped and confirmed unreachable, reloading a protected page loaded the cached branded sign-in screen. The preview server was restored afterward.
- All ten manifest icons matched their declared PNG dimensions; separate 192px and 512px maskable variants are provided. Branding, local fonts, route bundles, and install icons were checked in the generated precache. No API data cache is configured.

## Remaining limits

The production build still emits its existing 500kB initial-bundle warning (approximately 736kB raw / 171kB estimated transfer) and a 6kB component-style warning for the new overview (approximately 9.9kB, below the 10kB error limit). Budgets were not raised to hide them.

PWA installation and offline-shell behavior were checked locally. Physical iOS/Android devices, installed-app standalone behavior, and a deployed HTTPS origin were not tested. The interface deliberately does not offer offline authentication, private-media downloads, or queued administrative writes.

Implementation follows [Angular's service-worker guidance](https://angular.dev/ecosystem/service-workers/getting-started), [Angular's update guidance](https://angular.dev/ecosystem/service-workers/communications), and the [web app manifest guidance](https://web.dev/articles/add-manifest).

## Screenshots

These captures show the disposable local test collection.

![Desktop overview](screenshots/dashboard-desktop-rework.jpg)

![Mobile overview](screenshots/dashboard-mobile-rework.jpg)

![Service-worker update notice](screenshots/dashboard-update-notice.jpg)

## Upload dialog follow-up

Removed nested padding and constrained the upload dialog to a 560px maximum width. Long filenames truncate within their rows; only the form body scrolls, so the header and action footer remain available. Native multi-select tags were replaced with keyboard/touch-selectable chips. Queue editing and dismissal are locked during uploads, failed files remain for retry, and partial successes refresh the collection when the dialog closes.

Checked the reported 1047×715 viewport and a 320×568 phone viewport with a deliberately long generated-test filename: no horizontal dialog overflow and the footer stayed inside the viewport. A generated MP4 uploaded through the real API with its title and tag preserved. Five added tests cover accessible file controls, tag toggling, duplicate/invalid selections, upload locking/metadata, and partial-failure retry.

![Reworked upload dialog](screenshots/upload-dialog-rework.jpg)
