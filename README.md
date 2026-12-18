# gym-membership

Gym website built with Node.js, Express and MongoDB.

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
