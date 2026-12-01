# Installation

SafeSteps has no packages to install. It needs Node.js 22.5 or newer.

1. Copy `.env.example` to `.env` and adjust it if needed. The default port is 4024.
2. Load the first admin and the emergency tree:

   `npm run seed`

3. Start the app:

   `npm start`

4. Open http://localhost:4024

The first admin is `admin@local.com` with the password `admin777`. Change both through your own `.env` values (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`) before seeding anything real.

To wipe the data and start clean, run `npm run seed:reset` and then `npm run seed`.
