# Testing

## 1. Approach

| Level | Used | How |
|---|---|---|
| Integration testing (API) | Yes, automated | Each test sends an HTTP request to the Express app and checks the response. The request passes through the route, the authentication middleware and the database together. |
| Manual feature testing | Yes, during development | Ziad (Member 2) tried each of his features (plans and subscriptions) by hand as he finished it. |
| System testing | Manual | A person follows the steps in section 5 on the live site. |
| Unit testing | No | No function is tested in isolation. |

Integration tests were chosen because most of the project's rules depend on the routes, the login token and the database working together.

## 2. Tools

| Tool | Purpose |
|---|---|
| Jest | Runs the tests and checks the results |
| Supertest | Sends HTTP requests to the app without starting a real server |
| mongodb-memory-server | Runs a temporary MongoDB in memory, so real data is never touched |
| GitHub Actions | Runs all tests on every push and pull request to `main` |

## 3. How to run

```bash
npm install
npm test
```

The first run downloads MongoDB, so it takes a few minutes. To run one file:

```bash
npx jest tests/plans.test.js
```

## 4. Automated tests

There are 81 test cases in 10 files, one file per feature.

| Feature | File | Cases | What is checked |
|---|---|---|---|
| Accounts | `auth.test.js` | 15 | Register, login, profile, hashed passwords, duplicate emails, invalid and expired tokens, admin access |
| Attendance | `attendance.test.js` | 6 | Check-in, check-out, only one open visit, own visits only |
| Plans | `plans.test.js` | 8 | Listing by price, adding, editing and removing plans, validation, unique names |
| Subscriptions | `subscriptions.test.js` | 9 | Subscribing, one active subscription, expiry, cancelling, fixed price |
| Classes | `classes.test.js` | 13 | Listing, adding, editing and deleting classes, validation, capacity rules |
| Bookings | `bookings.test.js` | 8 | Booking, cancelling, no double booking, last spot |
| Trainers and BMI | `trainers.test.js` | 8 | Average rating, adding, editing and deleting trainers, BMI calculation |
| Reviews | `reviews.test.js` | 5 | Adding, one review per trainer, rating limits, who can delete |
| Contact | `contact.test.js` | 4 | Sending, validation, admin-only access, marking as read |
| Progress | `progress.test.js` | 5 | Adding entries, validation, own entries only, who can delete |
| **Total** | | **81** | |

### Types of cases

- **Success cases:** a valid request works and returns the right data.
- **Validation:** missing or wrong data returns 400.
- **Access control:** no login returns 401, and a member on an admin route returns 403.
- **Simultaneous requests:** several requests are sent at the same moment to check that only one succeeds, for example when booking the last spot.
- **Security:** database operators such as `{"$ne": null}` are rejected, and passwords are never returned.

### CI pipeline

The workflow in `.github/workflows/ci.yml` runs `npm test`. The site is deployed only if every test passes.

## 5. Manual system tests

**Site:** https://gym-membership-exlr.onrender.com
**Tested by:** Ziad, Youssef,Adam
**Date:** 22 December 2026

| ID | Steps | Expected result | Result |
|---|---|---|---|
| ST-1 | Register with a new email, then log in | The home page opens | Pass  |
| ST-2 | Log in with a wrong password | An error message appears | Pass  |
| ST-3 | Open Plans, choose a plan and confirm at checkout | The subscription appears as active under "My subscriptions" | Pass |
| ST-4 | Try to subscribe again while one is active | A second subscription is not created | Pass |
| ST-5 | Cancel the subscription | Its status becomes cancelled | Pass |
| ST-6 | Book a class, then open My Bookings | The class is in the list | Pass |
| ST-7 | Cancel the booking | The class leaves the list | Pass |
| ST-8 | Add a review to a trainer | The review and the new average rating appear | Pass |
| ST-9 | Calculate BMI for 75 kg and 175 cm | The result is 24.49, Normal | Pass |
| ST-10 | Check in, then check out | The visit appears with both times | Pass |
| ST-11 | Add a progress entry | The entry appears in the history | Pass |
| ST-12 | Send a contact message, then log in as admin and open `/admin.html` | The message appears on the dashboard |Pass  |
| ST-13 | As admin, add a plan, then open Plans | The new plan is shown | Pass  |
| ST-14 | Log out, then open `/plans.html` | The login page opens | Pass |

## 6. Limitations

- The web pages have no automated browser tests, so they are covered only by the manual tests.
- Performance and load testing were not done.
