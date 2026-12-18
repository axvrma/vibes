> Vibes 2.3 keeps Local and Network modes. Android uses persisted read-only document-tree grants; iOS/macOS use security-scoped bookmarks. Windows/Linux use readable filesystem folders; optional local thumbnails there require ffmpeg. Web offers Network Mode only. No broad storage grant is requested. Local identities use bounded content fingerprints with legacy state migration when available; cross-account network notes are namespaced. See [validation](../docs/VALIDATION-2.3.md) for native build and hardware limits.

# Vibes Application (Flutter)

A modern, high-performance TikTok-style video application built using Flutter. This app features vertical scrolling, likes, interactive notes, and fully seamless auto-play logic with background audio support.

It is completely cross-platform and natively supports **Mobile (Android/iOS)**, **Web**, and **Desktop (macOS, Windows, Linux)**.

## Key Architecture Choices
- **Video Playback**: Powered by the highly performant `media_kit` library.
- **State & Local Storage**: Managed using `Hive` for blistering fast local caching and offline capabilities.
- **Routing**: Built using Flutter's native declarative routing architecture.

## Local Development

### Running the App
1. Install dependencies:
```bash
flutter pub get
```

2. Run on your desired platform:

**Web (Chrome):**
```bash
flutter run -d chrome --dart-define=API_URL=http://localhost:3000/api
```

**Mobile:**
```bash
flutter run -d ios      # iOS Simulator / Device
flutter run -d android  # Android Emulator / Device
```

**Desktop:**
```bash
flutter run -d macos    # macOS
flutter run -d windows  # Windows
flutter run -d linux    # Linux
```
On a fresh install, Network mode starts with an empty server field. Enter your reachable HTTP(S) API address ending in `/api`; explicitly saved addresses are remembered. `API_URL` remains available for managed builds and web hosting, but does not prefill onboarding.

## Android release signing

Copy `android/key.properties.example` to `android/key.properties`, then fill in
your keystore path, alias and passwords locally. `storeFile` can be an absolute
path or a path relative to `android/app/`. Keep the keystore outside the checkout
and back it up securely. Release builds use these properties; debug builds do not
require them.

Signing files and local `.env` files are ignored throughout the repository.
Check `git status` before committing; ignore rules do not protect files already
tracked or values pasted into source code. Never paste a password into Gradle.
If signing material is confirmed to have been published, rotate/reset the exposed
credential through the applicable distribution service and remove it from Git
history; deleting the current file alone does not remove old copies.

## Production Deployment (Web)

For the Dockerized Web deployment, the app is compiled with specific build arguments to ensure it routes cleanly through the NGINX API Gateway:
```bash
flutter build web --base-href /app/ --dart-define=API_URL=/api
```
By defining `API_URL=/api`, the Flutter web application sends API calls to its own origin (e.g. `http://localhost/api`), gracefully bypassing any restrictive browser CORS policies.

*(See the `infra` folder for more details on running the entire stack!)*
