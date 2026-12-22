# Technical Documentation

## 1. Architecture

FitZone Gym is a client-server web application. One Express server serves the web pages and the REST API.

```
Browser (HTML, CSS, JavaScript)
   |  JSON over HTTP, with the login token
Express server (server.js)
   |  middleware/auth.js  checks the token and the role
   |  routes/             handles each request
   |  models/             defines and validates the data
MongoDB (Atlas)
```

| Layer | Folder | Responsibility |
|---|---|---|
| Pages | `public/` | What the user sees. `js/api.js` sends every authenticated request. |
| Routes | `routes/` | Request handling and business rules, one file per feature |
| Middleware | `middleware/` | Login and admin checks |
| Models | `models/` | Mongoose schemas, validation and indexes |
| Configuration | `config/db.js` | The database connection |
| Tests | `tests/` | API integration tests, one file per feature |

## 2. Authentication and authorization

1. `POST /api/auth/login` checks the password against its bcrypt hash and returns a JWT that is valid for one day.
2. The browser keeps the token in `sessionStorage`, so closing the tab ends the session.
3. `api.js` sends it with every request as `Authorization: Bearer <token>`.
4. `verifyToken` checks the token and loads the user from the database into `req.user`. A deleted user or a changed role takes effect immediately.
5. `isAdmin` runs after `verifyToken` and allows only users with the role `admin`.

`nav.js` sends users who are not logged in to the login page. This is only for convenience. The real protection is on the server.

## 3. API reference

Access levels: **Public** needs no login, **Member** needs a login, **Admin** needs an admin account.

### Accounts: `/api/auth`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| POST | `/register` | Public | `name`, `email`, `password` | Creates a member account |
| POST | `/login` | Public | `email`, `password` | Returns `token` and `user` |
| GET | `/me` | Member | | My profile |
| PUT | `/me` | Member | `name` | Updates my name |

### Attendance: `/api/attendance`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| POST | `/check-in` | Member | | Opens a visit |
| POST | `/check-out` | Member | | Closes my open visit |
| GET | `/me` | Member | | My last 50 visits |
| GET | `/` | Admin | | Members inside now and the last 100 visits |

### Plans: `/api/plans`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| GET | `/` | Public | | Plans on sale, cheapest first |
| GET | `/:id` | Public | | One plan |
| POST | `/` | Admin | `name`, `price`, `months` | Adds a plan |
| PUT | `/:id` | Admin | Any of the same fields | Edits a plan |
| DELETE | `/:id` | Admin | | Hides a plan from sale |

### Subscriptions: `/api/subscriptions`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| POST | `/` | Member | `planId` | Subscribes to a plan |
| GET | `/me` | Member | | My subscriptions, newest first |
| POST | `/cancel` | Member | | Cancels my active subscription |
| GET | `/` | Admin | | Active count and the last 100 subscriptions |

### Classes: `/api/classes`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| GET | `/` | Public | | All classes with the spots left |
| POST | `/` | Admin | `name`, `time`, `capacity` | Adds a class |
| PUT | `/:id` | Admin | Any of the same fields | Edits a class |
| DELETE | `/:id` | Admin | | Deletes a class and its bookings |

### Bookings: `/api/bookings`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| POST | `/` | Member | `classId` | Books a class |
| GET | `/me` | Member | | My bookings |
| DELETE | `/:id` | Member | | Cancels my booking |
| GET | `/` | Admin | | The last 100 bookings |

### Trainers: `/api/trainers`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| GET | `/` | Public | | Trainers with average rating and review count |
| POST | `/bmi` | Public | `weightKg`, `heightCm` | Returns `bmi` and `category` |
| POST | `/` | Admin | `name`, `speciality`, `bio` | Adds a trainer |
| PUT | `/:id` | Admin | Any of the same fields | Edits a trainer |
| DELETE | `/:id` | Admin | | Deletes a trainer and their reviews |

### Reviews: `/api/reviews`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| GET | `/trainer/:trainerId` | Public | | Reviews of one trainer |
| POST | `/` | Member | `trainerId`, `rating`, `comment` | Adds a review |
| DELETE | `/:id` | Member | | Deletes my review. An admin can delete any. |

### Contact: `/api/contact`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| POST | `/` | Public | `name`, `email`, `message` | Sends a message |
| GET | `/` | Admin | | All messages |
| GET | `/stats` | Admin | | Total and unread counts |
| PATCH | `/:id/read` | Admin | `isRead` (optional) | Marks as read or unread |
| DELETE | `/:id` | Admin | | Deletes a message |

### Progress: `/api/progress`

| Method | Path | Access | Body | Result |
|---|---|---|---|---|
| POST | `/` | Member | `weightKg`, `bodyFat`, `note`, `date` | Adds an entry |
| GET | `/me` | Member | | My entries and weight change |
| DELETE | `/:id` | Member | | Deletes my entry. An admin can delete any. |
| GET | `/` | Admin | | The last 100 entries of all members |

### Errors

Errors handled by the routes return JSON in the form `{ "error": "message" }`.

| Status | Meaning |
|---|---|
| 400 | Invalid data |
| 401 | Not logged in, or the token is invalid or expired |
| 403 | Not allowed for this user |
| 404 | Not found |
| 409 | Conflict with existing data |

## 4. Database

The database is MongoDB. See the class diagram in [DIAGRAMS.md](DIAGRAMS.md) for the relationships.

| Model | Main fields | Important rule |
|---|---|---|
| User | `name`, `email`, `password`, `role` | `email` is unique. `password` is left out of queries unless requested. |
| Attendance | `user`, `checkIn`, `checkOut` | One open visit per user (unique partial index) |
| Plan | `name`, `price`, `months`, `isActive` | The name is unique among plans on sale |
| Subscription | `user`, `plan`, `price`, `startDate`, `endDate`, `status` | One active subscription per user (unique partial index) |
| Class | `name`, `time`, `capacity`, `booked` | `booked` changes only through bookings |
| Booking | `user`, `gymClass` | One booking per user and class (unique index) |
| Trainer | `name`, `speciality`, `bio` | |
| Review | `trainer`, `user`, `rating`, `comment` | One review per user and trainer (unique index) |
| Message | `name`, `email`, `message`, `isRead` | Not linked to a user |
| Progress | `user`, `date`, `weightKg`, `bodyFat`, `note` | Indexed by user and date |

## 5. Design decisions

- **Rules enforced by the database.** Checking first and saving second can fail when two requests arrive together. Unique indexes reject the second one, and the API returns 409.
- **Booking the last spot.** The free-spot check and the increase of `booked` are one database operation, so a class cannot be overbooked. If saving the booking then fails, the spot is given back.
- **Hidden plans.** A removed plan is only marked inactive, so old subscriptions still show it.
- **Stored price.** A subscription keeps the price at the time of subscribing.
- **Expiry without a scheduled job.** Ended subscriptions are marked expired whenever subscriptions are read or changed.
- **Text checks.** Login and contact accept only text values, which blocks database operators sent as input.

## 6. Configuration

| Variable | Needed for |
|---|---|
| `MONGO_URI` | The database connection (required) |
| `JWT_SECRET` | Signing the login tokens (required) |
| `PORT` | The server port, 3000 by default |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `npm run seed` only |

`npm run seed` creates the admin account and the starting plans, trainers, classes and sample messages. It is safe to run again, but it resets the admin password and the starting plans to the configured values.

## 7. CI/CD

1. A push or pull request to `main` starts the workflow in `.github/workflows/ci.yml`.
2. The `test` job installs the packages and runs all tests.
3. On a push to `main`, the `deploy` job runs only if the tests pass. It calls the Render deploy hook, which is stored as a repository secret.
4. Render deploys the new version.
