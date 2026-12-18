> Vibes 2.3: Node 22.17+ (22.x); see [API contracts](../docs/API-2.3.md), [upgrade/backup guide](../docs/UPGRADE-2.3.md) and [validation](../docs/VALIDATION-2.3.md). Production requires explicit AUTH_ACCESS_TOKEN_SECRET and AUTH_REFRESH_TOKEN_PEPPER. MEDIA_ROOTS defaults to no authorized external roots.

# Vibes Backend Server (Node.js)

The core engine powering the Vibes application. It's built on Express.js and utilizes `better-sqlite3` for a lightning-fast, zero-configuration local database.

## Features
- **Video Storage & Streaming**: Uses native OS streams and FFmpeg to handle video uploads, thumbnails, and optimized streaming.
- **JWT Authentication**: Secures administrative dashboard routes and private endpoints.
- **SQLite Database**: Persists videos, categories, settings, and user metadata directly to disk with exceptional read performance.

## Local Development

### 1. Installation
Use Node.js 22.17+ within the 22.x series. Native SQLite bindings must be
installed using the same Node major version used to run the server.
```bash
nvm use
npm ci
```

### 2. Environment Variables
Copy the environment template and configure your local values:
```bash
cp .env.example .env
```

Set distinct random values for `AUTH_ACCESS_TOKEN_SECRET` and
`AUTH_REFRESH_TOKEN_PEPPER`. `CORS_ORIGIN` must list the exact browser origins,
separated by commas; a wildcard is rejected. Keep `.env` local.

### 3. Initialize Admin Account
To create a fresh admin user to log into the Angular dashboard:
```bash
npm run build
npm run create-admin
```

### 4. Run the Server
Start the server in development mode with automatic restarts:
```bash
npm run dev
```

## Production Deployment (Docker)

When deploying via the `infra` docker-compose stack, this server is bundled with FFmpeg and runs behind an NGINX API Gateway. A Docker volume (`vibes_data`) securely mounts to `/app/data` to persist your SQLite database and video uploads across container restarts.

*(See the `infra` folder for more details on running the entire stack!)*
