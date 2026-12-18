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
| Dashboard | 21: 5 low, 14 moderate, 2 high; 0 critical | 0 findings |
| Website | 0 findings | 0 findings |

Remaining dashboard findings are development tooling: the two high findings are
Spartan CLI and its Zod 3 dependency. Other chains include Karma/glob/rimraf,
Nx/minimatch, ts-morph, HTML selector parsing and pinned semver. Some have no
compatible upstream fix. They were not suppressed or forcibly replaced across
major versions. A clean production audit does not establish that build tooling
is vulnerability-free.

## Validation

| Check | Result |
| --- | --- |
| Backend TypeScript build / tests, Node 22.24 | Passed; 38 tests |
| Dashboard production build / ChromeHeadless tests, Node 24.24 | Passed; 70 tests |
| Flutter analyzer / tests | No analyzer issues; 23 tests passed |
| Flutter web production build (`/app/`, `/api`) | Passed |
| Website typecheck / lint / unit tests / build / prerender, Node 24.24 | Passed; 10 tests |
| Website Playwright desktop/mobile | 23 passed, 3 intentional skips |
| Git object integrity | `git fsck --full` passed; one dangling tree, no corruption |
| Whitespace | `git diff --check` passed |
| Gitleaks history and source snapshot | Passed with the precise icon false-positive exception |
| Signing/environment Git ignore rules | Sensitive sample paths ignored; examples remain unignored |

Dashboard build warnings remain: initial bundle about 736 kB versus a 500 kB
warning budget; overview styles about 9.92 kB and shell styles about 7.41 kB versus
6 kB warning budgets. Error budgets pass.

Docker was unavailable because its daemon was not running, so container rebuilds
and integration were not repeated. Native Android/Apple/Windows/Linux builds,
release signing and physical-device playback were not validated in this review.
Earlier validation documents describe historical results, not checks repeated
here. No deployment or production database migration was performed.
