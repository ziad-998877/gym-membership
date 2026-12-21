# gym-membership

[![CI](https://github.com/ziad-998877/gym-membership/actions/workflows/ci.yml/badge.svg)](https://github.com/ziad-998877/gym-membership/actions/workflows/ci.yml)

Gym website built with Node.js, Express and MongoDB.

**Live site:** https://gym-membership-exlr.onrender.com (free instance, the first visit can take up to a minute to wake up)

## Deployment (CI/CD)

- **Pipeline:** GitHub Actions ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs `npm ci` and `npm test`
  on every push and pull request to `main`.
- **Deploy:** when the tests pass on a push to `main`, the `deploy` job calls the Render deploy hook
  (stored as the `RENDER_DEPLOY_HOOK_URL` repository secret). Render's own auto-deploy is off, so only
  tested code goes live.
- **Hosting:** the app runs on Render. The database is MongoDB Atlas, a GitHub Student Developer Pack partner.
- **Secrets:** `MONGO_URI` and `JWT_SECRET` are set in Render's environment settings, never in the repo.

## Run it locally

Needs Node.js 20.19 or newer and a MongoDB database (a free MongoDB Atlas cluster or a local install).

1. `npm install`
2. Copy `.env.example` to `.env` and fill in `MONGO_URI` and `JWT_SECRET`
3. Optional: set `ADMIN_EMAIL` and `ADMIN_PASSWORD`, then `npm run seed` to create the admin account
4. `npm start` and open http://localhost:3000

## Tests

`npm test`

Tests use a temporary in-memory MongoDB, never the one in `.env`. The first run downloads MongoDB
(up to 1 GB on Windows), so it takes a few minutes. To use a smaller version (about 280 MB), set
`MONGOMS_VERSION=4.4.29` in your terminal first.

## Protecting a route

```js
const { verifyToken, isAdmin } = require('../middleware/auth');

router.get('/mine', verifyToken, (req, res) => { /* req.user is the logged-in user */ });
router.get('/all', verifyToken, isAdmin, (req, res) => { /* admins only */ });
```

In the pages, load `/js/api.js` and call `api('/api/...')`. It sends the login token for you.
