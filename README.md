gym-membership

CI

FitZone Gym is a website where gym members manage their membership online, and admins manage the gym from one dashboard. It is built with Node.js, Express and MongoDB.

Live site: https://gym-membership-exlr.onrender.com (free instance, the first visit can take up to a minute to wake up)

Features
Member	Features
Yousef (Member 1)	Accounts and profile, attendance (check-in and check-out)
Ziad (Member 2)	Membership plans, subscriptions
Adam (Member 3)	Class schedule, class bookings
Ali (Member 4)	Trainers and BMI calculator, trainer reviews
Omar (Member 5)	Contact messages, progress tracking

Admins can also manage plans, classes, trainers and messages at /admin.html.

Documentation
Software Requirements Specification
UML diagrams
Technical documentation
Testing
Scrum: milestones, meeting 1, meeting 2
Deployment (CI/CD)
Pipeline: GitHub Actions (.github/workflows/ci.yml) runs npm ci and npm test on every push and pull request to main.
Deploy: when the tests pass on a push to main, the deploy job calls the Render deploy hook (stored as the RENDER_DEPLOY_HOOK_URL repository secret). Render's own auto-deploy is off, so only tested code goes live.
Hosting: the app runs on Render. The database is MongoDB Atlas, a GitHub Student Developer Pack partner.
Secrets: MONGO_URI and JWT_SECRET are set in Render's environment settings, never in the repo.
Run it locally

Needs Node.js 20.19 or newer and a MongoDB database (a free MongoDB Atlas cluster or a local install).

npm install
Copy .env.example to .env and fill in MONGO_URI and JWT_SECRET
Optional: set ADMIN_EMAIL and ADMIN_PASSWORD, then npm run seed to create the admin account
npm start and open http://localhost:3000
Tests

npm test

Tests use a temporary in-memory MongoDB, never the one in .env. The first run downloads MongoDB (up to 1 GB on Windows), so it takes a few minutes. To use a smaller version (about 280 MB), set MONGOMS_VERSION=4.4.29 in your terminal first.

Protecting a route
js
const { verifyToken, isAdmin } = require('../middleware/auth');

router.get('/mine', verifyToken, (req, res) => { /* req.user is the logged-in user */ });
router.get('/all', verifyToken, isAdmin, (req, res) => { /* admins only */ });

In the pages, load /js/api.js and call api('/api/...'). It sends the login token for you.