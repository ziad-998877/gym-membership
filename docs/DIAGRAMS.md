# UML Diagrams

These UML diagrams describe the FitZone Gym system as it is implemented. They follow the notation of Chapter 5 (System Modeling).

1. [Use case diagram](#1-use-case-diagram)
2. [Sequence diagrams](#2-sequence-diagrams)
3. [Class diagram](#3-class-diagram)

## 1. Use case diagram

![Use case diagram](diagrams/01-use-case.png)

- **Generalization:** a Member can do everything a Visitor can, and an Admin can do everything a Member can.
- **Include:** subscribing, booking and reviewing always start from viewing the plans, classes or trainers.
- **Extend:** cancelling is an optional step while viewing subscriptions or bookings.

Visitor use cases other than Register and Log in are open at API level. The website pages ask for a login first.

### Tabular description: Subscribe to plan

| FitZone Gym: Subscribe to plan | |
|---|---|
| Actors | Member |
| Description | A member chooses a plan that is on sale and confirms it. The system creates a subscription that starts now and ends after the plan's number of months. |
| Data | Plan ID, and the member's identity from the login token |
| Stimulus | The member clicks "Confirm subscription" on the checkout page |
| Response | Confirmation with the plan name and the end date |
| Comments | The member must be logged in and must not have another active subscription. No payment is collected in this version. |

## 2. Sequence diagrams

### 2.1 Log in

![Log in](diagrams/02-sequence-login.png)

The same error is returned for a wrong email and a wrong password, so nobody can find out which emails are registered from the login form.

### 2.2 Subscribe to plan

![Subscribe to plan](diagrams/03-sequence-subscribe.png)

A unique index in the database allows only one active subscription per user. A second one causes a duplicate error, which becomes a 409 response.

### 2.3 Book class

![Book class](diagrams/04-sequence-book-class.png)

Checking for a free spot and taking it is one database step, so two members cannot both get the last spot.

The subscribe and book diagrams start with a valid token. Without one, the middleware returns 401 and the page goes back to the login page.

## 3. Class diagram

![Class diagram](diagrams/05-class.png)

- Each class is a Mongoose model in `models/`. The operations are implemented in the matching files in `routes/`, except `expireOld()`, which is in the model.
- **Composition:** deleting a class deletes its bookings, and deleting a trainer deletes the trainer's reviews.
- **Association:** a plan is only hidden when removed, so its subscriptions remain.
- Member and Admin are not subclasses. The code has one `User` class with a `role`.
- A slash marks a derived attribute: `spotsLeft` is capacity minus booked, and `rating` is the average of the reviews.
- `Message` has no association because a message can be sent without an account.
