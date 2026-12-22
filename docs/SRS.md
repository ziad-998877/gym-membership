# Software Requirements Specification (SRS)

**Project:** FitZone Gym (gym-membership)
**Version:** 2.0 (Phase 2)
**Repository:** https://github.com/ziad-998877/gym-membership
**Live site:** https://gym-membership-exlr.onrender.com

## 1. Introduction

### 1.1 Purpose

This document describes what the FitZone Gym system does, who uses it, and the rules it must follow. It is written for the development team and the course staff.

### 1.2 Scope

FitZone Gym is a web application where gym members manage their membership online. Members can subscribe to a plan, book classes, review trainers, check in and out, and track their progress. Admins manage the gym's data from one dashboard.

Out of scope in this version:

- Online payment. The checkout page confirms a subscription, but no money is collected.
- Password reset and email verification.
- Email or SMS notifications.
- A mobile application.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Visitor | Someone who is not logged in |
| Member | A registered user with the role `member` |
| Admin | A user with the role `admin` |
| Plan | A membership offer with a name, a price and a length in months |
| Subscription | A member's purchase of a plan, with a start date and an end date |
| Visit | One check-in and its check-out |
| JWT | JSON Web Token, the signed token that proves who is logged in |

## 2. Overall description

### 2.1 Users

| User | Can do |
|---|---|
| Visitor | Register and log in. The API also lets visitors read plans, classes, trainers and reviews, calculate BMI, and send a contact message. |
| Member | Everything a visitor can do, plus manage their own profile, subscription, bookings, reviews, visits and progress |
| Admin | Everything a member can do, plus manage plans, classes, trainers and messages, and see the records of all members |

The website pages ask for a login first. The public access listed for visitors is at API level.

### 2.2 Operating environment

| Part | Technology |
|---|---|
| Server | Node.js 20.19 or newer, Express 5 |
| Database | MongoDB through Mongoose, hosted on MongoDB Atlas |
| Client | HTML, CSS and JavaScript in a web browser |
| Hosting | Render |
| CI/CD | GitHub Actions |

### 2.3 Constraints

- The server does not start without `MONGO_URI` and `JWT_SECRET`.
- Admin accounts are created only by the seed script, never through registration.
- The live site is on a free instance, so the first visit can take up to a minute.

## 3. Functional requirements

Each requirement has an ID so that it can be linked to code and tests in section 6.

### 3.1 F1: Accounts and authentication (Member 1)

| ID | Requirement |
|---|---|
| FR-1.1 | A visitor can register with a name, an email and a password. |
| FR-1.2 | The system rejects a name over 60 characters, an invalid email, or a password under 8 characters. |
| FR-1.3 | The system rejects an email that is already registered. |
| FR-1.4 | A new account always gets the role `member`, whatever the request contains. |
| FR-1.5 | A registered user can log in with email and password and receives a token valid for one day. |
| FR-1.6 | A logged-in user can view their profile and change their name. |

### 3.2 F2: Attendance (Member 1)

| ID | Requirement |
|---|---|
| FR-2.1 | A member can check in, and check out of an open visit. |
| FR-2.2 | A member can have only one open visit at a time. |
| FR-2.3 | A member can see their last 50 visits, newest first. |
| FR-2.4 | An admin can see how many members are inside now and the last 100 visits. |

### 3.3 F3: Membership plans (Member 2)

| ID | Requirement |
|---|---|
| FR-3.1 | Anyone can list the plans on sale, cheapest first, and view one plan. |
| FR-3.2 | An admin can add, edit and remove plans. |
| FR-3.3 | A plan needs a name of up to 40 characters, a price of 0 or more, and a length of 1 to 24 months. |
| FR-3.4 | Two plans on sale cannot have the same name. |
| FR-3.5 | Removing a plan hides it from sale but keeps it in the database, so old subscriptions still show it. |

### 3.4 F4: Subscriptions (Member 2)

| ID | Requirement |
|---|---|
| FR-4.1 | A member can subscribe to a plan that is on sale. |
| FR-4.2 | The system sets the end date from the start date and the plan's length. |
| FR-4.3 | The subscription stores the price at the time of subscribing, so later price changes do not affect it. |
| FR-4.4 | A member can have only one active subscription at a time. |
| FR-4.5 | A member can cancel their active subscription and see their subscription history. |
| FR-4.6 | An active subscription becomes `expired` after its end date. This is updated whenever subscriptions are read or changed. |
| FR-4.7 | An admin can see the number of active subscriptions and the last 100 subscriptions. |

### 3.5 F5: Classes (Member 3)

| ID | Requirement |
|---|---|
| FR-5.1 | Anyone can list the classes with their time, capacity and spots left. |
| FR-5.2 | An admin can add, edit and delete classes. |
| FR-5.3 | A class needs a name, a time and a whole-number capacity from 1 to 500. |
| FR-5.4 | The capacity cannot be set below the number of members already booked. |
| FR-5.5 | Deleting a class also deletes its bookings. |

### 3.6 F6: Class bookings (Member 3)

| ID | Requirement |
|---|---|
| FR-6.1 | A member can book a class that has a free spot. |
| FR-6.2 | A member cannot book the same class twice. |
| FR-6.3 | The system never accepts more bookings than the class capacity, even when members book at the same moment. |
| FR-6.4 | A member can see their bookings and cancel their own, which frees the spot. |
| FR-6.5 | An admin can see the last 100 bookings. |

### 3.7 F7: Trainers and BMI (Member 4)

| ID | Requirement |
|---|---|
| FR-7.1 | Anyone can list the trainers with their average rating and number of reviews. |
| FR-7.2 | An admin can add, edit and delete trainers. |
| FR-7.3 | Deleting a trainer also deletes the trainer's reviews. |
| FR-7.4 | Anyone can calculate BMI from weight (kg) and height (cm) and get a category: Underweight, Normal, Overweight or Obese. |

### 3.8 F8: Trainer reviews (Member 4)

| ID | Requirement |
|---|---|
| FR-8.1 | Anyone can read a trainer's reviews. They show the reviewer's name but never the email. |
| FR-8.2 | A member can review a trainer with a whole-number rating from 1 to 5 and an optional comment of up to 300 characters. |
| FR-8.3 | A member can review each trainer only once. |
| FR-8.4 | A member can delete their own review. An admin can delete any review. |

### 3.9 F9: Contact messages (Member 5)

| ID | Requirement |
|---|---|
| FR-9.1 | Anyone can send a message with a name, a valid email and a text of up to 1000 characters. |
| FR-9.2 | Only an admin can read messages and see the total and unread counts. |
| FR-9.3 | An admin can mark a message as read or unread, and delete it. |

### 3.10 F10: Progress tracking (Member 5)

| ID | Requirement |
|---|---|
| FR-10.1 | A member can add an entry with a weight, and optionally body fat, a note and a date. |
| FR-10.2 | Weight must be 20 to 400 kg, body fat 1 to 75 %, and a note 200 characters at most. |
| FR-10.3 | The date cannot be in the future. |
| FR-10.4 | A member can see their last 100 entries and the weight change across them. |
| FR-10.5 | A member can delete their own entries. An admin can delete any entry. |
| FR-10.6 | An admin can see the last 100 entries of all members. |

## 4. Non-functional requirements

| ID | Type | Requirement |
|---|---|---|
| NFR-1 | Security | Passwords are stored only as bcrypt hashes and are never returned by the API. |
| NFR-2 | Security | Protected routes require a valid token. Admin routes also check the role from the database on every request. |
| NFR-3 | Security | A member's identity is taken from the token, never from the request body. |
| NFR-4 | Security | Secrets are kept in environment variables and never in the repository. |
| NFR-5 | Data integrity | One active subscription, one open visit, one booking per class and one review per trainer are enforced by unique database indexes. |
| NFR-6 | Reliability | Every push and pull request to `main` runs the tests, and the site is deployed only if they pass. |
| NFR-7 | Usability | Failed validation returns a clear message with a matching HTTP status code. |
| NFR-8 | Maintainability | The code is split into models, routes, middleware and pages, and each feature has its own route file. |
| NFR-9 | Testability | Tests run on a temporary in-memory database and never touch real data. |

## 5. External interfaces

### 5.1 User interface

| Page | Purpose |
|---|---|
| `/` | Log in and register |
| `/index.html` | Home |
| `/plans.html`, `/checkout.html` | Plans, subscribing and subscription history |
| `/classes.html`, `/my-bookings.html` | Class schedule and bookings |
| `/trainers.html` | Trainers, reviews and BMI calculator |
| `/attendance.html` | Check-in, check-out and visits |
| `/progress.html` | Progress entries |
| `/contact.html` | Contact form |
| `/profile.html` | Profile |
| `/admin.html` | Admin dashboard |

### 5.2 Software interface

The client talks to the server through a REST API under `/api`, using JSON. Protected requests send the header `Authorization: Bearer <token>`.

| Status | Meaning |
|---|---|
| 200, 201 | Success, created |
| 400 | Invalid data |
| 401 | Not logged in, or the token is invalid or expired |
| 403 | Logged in but not allowed |
| 404 | Not found |
| 409 | Conflict with existing data, such as a second active subscription |

## 6. Traceability

| Feature | Owner | Routes | Tests |
|---|---|---|---|
| F1 Accounts | Member 1 | `routes/auth.js` | `tests/auth.test.js` |
| F2 Attendance | Member 1 | `routes/attendance.js` | `tests/attendance.test.js` |
| F3 Plans | Member 2 | `routes/plans.js` | `tests/plans.test.js` |
| F4 Subscriptions | Member 2 | `routes/subscriptions.js` | `tests/subscriptions.test.js` |
| F5 Classes | Member 3 | `routes/classes.js` | `tests/classes.test.js` |
| F6 Bookings | Member 3 | `routes/bookings.js` | `tests/bookings.test.js` |
| F7 Trainers and BMI | Member 4 | `routes/trainers.js` | `tests/trainers.test.js` |
| F8 Reviews | Member 4 | `routes/reviews.js` | `tests/reviews.test.js` |
| F9 Contact | Member 5 | `routes/contact.js` | `tests/contact.test.js` |
| F10 Progress | Member 5 | `routes/progress.js` | `tests/progress.test.js` |

## 7. Known limitations

- Booking a class does not require an active subscription.
- Cancelling a subscription takes effect immediately, and there is no refund process.
- Class times are stored as text, such as "Monday 10:00 AM", so the system does not detect time clashes.
