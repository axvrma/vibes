# Code integrity review — 18 December 2026

Reviewed the working tree at baseline commit `7899688`, including the existing
uncommitted app, dashboard and server changes. Those changes were preserved.
This review combines automated checks with inspection of authentication,
authorization, media paths/streaming, migrations and signing configuration.

## Keystore investigation and fixes

No committed keystore, private key or literal Android signing password was found
in the current source or the 49 commits reachable through local and remote-tracking
branches. Remote branch heads matched the locally available branches; the remote
has no tags. A separate check examined 1,164 historical file blobs for signing
assignments, keystore headers, private keys and common token formats.

The `keyAlias`, `keyPassword`, `storeFile` and `storePassword` assignments in
`app/android/app/build.gradle.kts` read local properties; they contain no signing
values. Historical versions of those assignments also read properties.

Gitleaks 8.30.1 found one false positive in the Lucide icon registration in
`dashboard/src/app/pages/users.page.ts`. The configuration permits only that exact
line in that file for that rule. History and the current tracked/unignored source
snapshot then passed. Custom rules detect even short passwords in signing
properties files and hardcoded Gradle signing passwords; synthetic checks verified
both rules and the inherited generic-secret rule.

Changes:

- Root ignore rules now cover local environment variants, signing properties and
  their copies, JKS/keystore files, P12/PFX files, private `.key` files and Apple
  provisioning profiles. Empty example files remain eligible for Git.
- Docker contexts exclude environment variants; the Flutter web context also
  excludes native signing material. Git ignore rules alone do not protect Docker
  build contexts.
- Added an empty Android signing properties template and local setup instructions.
  The Gradle properties input stream now closes after loading.
- Added `.gitleaks.toml` for repeatable checks. With Gitleaks installed, run from
  the repository root:

  ```sh
  gitleaks git --redact --log-opts='--all' .
  # After staging a proposed commit:
  gitleaks git --redact --pre-commit --staged .
  ```

No history rewrite, credential rotation or remote push was performed because no
exposed signing credential was identified. The scan does not cover deleted remote
refs, external clones, CI logs, release downloads or secrets held outside Git.
If a specific exposed value or commit is subsequently identified, removing it
from the latest files alone would not resolve the exposure.

## Dependency and test fixes

- Updated backend transitive dependencies to clear the Vite/cross-spawn alerts.
- Updated Angular build/CLI tooling to 22.3.2 and applied compatible dependency
  fixes. The Angular runtime packages retain their existing versions.
- Updated website Vite to 8.3.7 and the pinned minimatch override to 11.0.18,
  with compatible transitive fixes.
- Backend CLI tests now use unique temporary databases rather than deleting a
  fixed database in the repository's data directory. They invoke the current Node
  executable and local `tsx`, avoiding nested `npx` configuration/runtime failures.
- Added `server/.nvmrc` for Node 22. Corrected backend setup documentation that
  recommended Node 20, rejected wildcard CORS and an unbuilt admin CLI.

Final npm audit results observed during this review:

| Component | All dependencies | Production dependencies |
| --- | --- | --- |
| Server | 0 findings | 0 findings |
| Dashboard | 0 findings (after follow-up) | 0 findings |
| Website | 0 findings | 0 findings |

The dashboard follow-up removed the unused Spartan code generator and its
vulnerable Nx/Zod/HTML-parser dependency tree. Its checked-in Helm components and
runtime Brain dependency remain. Karma/Jasmine and their vulnerable glob/rimraf
chain were replaced by Angular's Vitest browser runner with Playwright Chromium;
all 70 existing tests were migrated. Three additional routing tests cover Videos
and Saved navigation, rejected private deep links, and session expiry while the
lazy workspace is already active. A compatible semver patch cleared the last
transitive alert. No audit suppressions, forced incompatible overrides or reduced
audit scope were used.

The protected workspace is now a lazy parent route, preserving existing URLs and
checking authorization on child navigation. Sidebar, shared notices and overview
panels are separate components with their own styles. Production Tailwind scans
only application sources and used Helm primitives; test styles retain the full
component gallery. This removes unused CSS without deleting gallery components.
The original size budgets are unchanged. `npm run check` now runs the dashboard
production build, browser tests and full dependency audit.

## Validation

| Check | Result |
| --- | --- |
| Backend TypeScript build / tests, Node 22.24 | Passed; 38 tests |
| Dashboard production build / Vitest Chromium tests, Node 24.24 | Passed; 73 tests, including 3 new lazy-route/session regressions |
| Flutter analyzer / tests | No analyzer issues; 23 tests passed |
| Flutter web production build (`/app/`, `/api`) | Passed |
| Website typecheck / lint / unit tests / build / prerender, Node 24.24 | Passed; 10 tests |
| Website Playwright desktop/mobile | 23 passed, 3 intentional skips |
| Git object integrity | `git fsck --full` passed; one dangling tree, no corruption |
| Whitespace | `git diff --check` passed |
| Gitleaks history and source snapshot | Passed with the precise icon false-positive exception |
| Signing/environment Git ignore rules | Sensitive sample paths ignored; examples remain unignored |

Dashboard size warnings were resolved in the follow-up:

| Production output | Before | After |
| --- | --- | --- |
| Initial bundle | 736.24 kB | 462.77 kB |
| Global stylesheet | 166.70 kB | 77.79 kB |
| Initial estimated transfer size | 165.04 kB | 116.43 kB |

Both root and `/dashboard/` production builds pass with no warnings under the
original 500 kB initial / 6 kB component-style warning limits. The split components
all pass their individual style budgets. The old 7.41 kB shell and 9.92 kB overview
are now divided by their UI responsibilities; styles were not moved into global
CSS to bypass the component budget.

The follow-up was made from clean commit `32862e1`. A clean `npm ci` was followed
by the complete dashboard checks. Actual Chrome desktop (1440 px) and mobile
(375 px) checks against the production output exercised overview rendering,
Videos/Saved navigation, the mobile drawer, sign-in and offline notices, and
observed no horizontal page overflow or uncaught browser errors. These UI checks
used a disposable mock API, not a production account or database.

Docker was unavailable because its daemon was not running, so container rebuilds
and integration were not repeated. Native Android/Apple/Windows/Linux builds,
release signing and physical-device playback were not validated in this review.
Earlier validation documents describe historical results, not checks repeated
here. No deployment or production database migration was performed.
