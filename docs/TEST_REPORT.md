# Test report

Generated with `npm run coverage` in `backend/`.

```
 PASS tests/api.test.ts > auth endpoints > POST /api/auth/register returns 201 with user and token
 PASS tests/api.test.ts > auth endpoints > rejects a duplicate registration with 409 and a clear error
 PASS tests/api.test.ts > auth endpoints > cannot self-assign the admin role
 PASS tests/api.test.ts > auth endpoints > POST /api/auth/login returns 401 for bad credentials
 PASS tests/api.test.ts > route protection > get /api/events needs a token
 PASS tests/api.test.ts > route protection > get /api/events/search needs a token
 PASS tests/api.test.ts > route protection > post /api/events needs a token
 PASS tests/api.test.ts > route protection > post /api/events/1/book needs a token
 PASS tests/api.test.ts > route protection > get /api/bookings/me needs a token
 PASS tests/api.test.ts > route protection > post /api/bookings/1/cancel needs a token
 PASS tests/api.test.ts > route protection > rejects a malformed token
 PASS tests/api.test.ts > route protection > admin-only endpoints return 403 for normal users
 PASS tests/api.test.ts > events > admin creates, lists, searches, updates, adds seats and deletes
 PASS tests/api.test.ts > events > rejects a duplicate event code with 409
 PASS tests/api.test.ts > events > returns 400 for invalid input and 400 for a non-numeric id
 PASS tests/api.test.ts > bookings > books tickets, shows them in /bookings/me, and cancels them
 PASS tests/api.test.ts > bookings > rejects invalid ticket counts with 400 and leaves seats alone
 PASS tests/api.test.ts > bookings > rejects booking a past event (409)
 PASS tests/api.test.ts > bookings > forbids cancelling someone else's booking (403)
 PASS tests/api.test.ts > misc > returns JSON 404 for unknown routes and 400 for malformed JSON
 PASS tests/api.test.ts > misc > exposes a health check
 PASS tests/eventService.test.ts > EventService.create > stores an event and returns it with price in currency units
 PASS tests/eventService.test.ts > EventService.create > rejects a duplicate event code (case-insensitive) with a clear error
 PASS tests/eventService.test.ts > EventService.create > rejects invalid code = ""
 PASS tests/eventService.test.ts > EventService.create > rejects invalid name = "   "
 PASS tests/eventService.test.ts > EventService.create > rejects invalid venue = undefined
 PASS tests/eventService.test.ts > EventService.create > rejects invalid category = 5
 PASS tests/eventService.test.ts > EventService.create > rejects invalid dateTime = "not-a-date"
 PASS tests/eventService.test.ts > EventService.create > rejects invalid price = -1
 PASS tests/eventService.test.ts > EventService.create > rejects invalid price = "10"
 PASS tests/eventService.test.ts > EventService.create > rejects invalid seatsAvailable = -5
 PASS tests/eventService.test.ts > EventService.create > rejects invalid seatsAvailable = 2.5
 PASS tests/eventService.test.ts > EventService.list & search > lists only upcoming events ordered by date
 PASS tests/eventService.test.ts > EventService.list & search > searches by name or venue text
 PASS tests/eventService.test.ts > EventService.list & search > treats LIKE wildcards in search text literally
 PASS tests/eventService.test.ts > EventService.list & search > filters by category
 PASS tests/eventService.test.ts > EventService.list & search > filters by inclusive date range (date-only "to" covers the whole day)
 PASS tests/eventService.test.ts > EventService.list & search > filters by price range
 PASS tests/eventService.test.ts > EventService.list & search > can include past events on request
 PASS tests/eventService.test.ts > EventService.list & search > rejects malformed filters
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > updates details but keeps seats untouched
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > allows an event to keep its own code but rejects another event's code
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > throws not found for unknown events
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > deletes an event
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > refuses to delete an upcoming event that has confirmed bookings
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > adds seats to an event
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > rejects invalid seat count 0
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > rejects invalid seat count -3
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > rejects invalid seat count 1.5
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > rejects invalid seat count "5"
 PASS tests/eventService.test.ts > EventService.update / delete / addSeats > rejects invalid seat count null
 PASS tests/bookingService.test.ts > BookingService.book > creates a confirmed booking, computes the total and reduces seats
 PASS tests/bookingService.test.ts > BookingService.book > can book exactly the remaining seats, then the event is sold out
 PASS tests/bookingService.test.ts > BookingService.book > rejects ticket count 0 and leaves seats unchanged
 PASS tests/bookingService.test.ts > BookingService.book > rejects ticket count -1 and leaves seats unchanged
 PASS tests/bookingService.test.ts > BookingService.book > rejects ticket count 1.5 and leaves seats unchanged
 PASS tests/bookingService.test.ts > BookingService.book > rejects ticket count "2" and leaves seats unchanged
 PASS tests/bookingService.test.ts > BookingService.book > rejects ticket count null and leaves seats unchanged
 PASS tests/bookingService.test.ts > BookingService.book > rejects ticket count undefined and leaves seats unchanged
 PASS tests/bookingService.test.ts > BookingService.book > rejects ticket count null and leaves seats unchanged
 PASS tests/bookingService.test.ts > BookingService.book > rejects more tickets than seats available and leaves seats unchanged
 PASS tests/bookingService.test.ts > BookingService.book > rejects booking an event that has already started
 PASS tests/bookingService.test.ts > BookingService.book > rejects an unknown event
 PASS tests/bookingService.test.ts > BookingService.book > keeps the price at the time of booking when the event price changes later
 PASS tests/bookingService.test.ts > BookingService.cancel > marks the booking cancelled and returns tickets to the seats
 PASS tests/bookingService.test.ts > BookingService.cancel > cannot cancel twice, and seats are not returned twice
 PASS tests/bookingService.test.ts > BookingService.cancel > only the user who made the booking can cancel it
 PASS tests/bookingService.test.ts > BookingService.cancel > cannot cancel once the event has started
 PASS tests/bookingService.test.ts > BookingService.cancel > throws not found for an unknown booking
 PASS tests/bookingService.test.ts > BookingService.listForUser > lists only the user's bookings, newest first, with event info and cancellable flag
 PASS tests/authService.test.ts > AuthService > registers a user with the "user" role and never returns the password hash
 PASS tests/authService.test.ts > AuthService > rejects a duplicate email regardless of case
 PASS tests/authService.test.ts > AuthService > rejects invalid registration 0
 PASS tests/authService.test.ts > AuthService > rejects invalid registration 1
 PASS tests/authService.test.ts > AuthService > rejects invalid registration 2
 PASS tests/authService.test.ts > AuthService > logs in with correct credentials and issues a verifiable token
 PASS tests/authService.test.ts > AuthService > rejects wrong password and unknown email with the same message
 PASS tests/authService.test.ts > AuthService > rejects a tampered token
 PASS tests/authService.test.ts > AuthService > can create an admin account (used by seeding)
 Test Files  4 passed (4)
      Tests  79 passed (79)
All files          |   97.27 |     90.1 |    93.1 |   97.27 |                   
  app.ts           |   89.28 |       75 |   66.66 |   89.28 | 51-53             
  config.ts        |       0 |      100 |     100 |       0 | 2-9               
  db.ts            |     100 |      100 |     100 |     100 |                   
  errors.ts        |     100 |      100 |     100 |     100 |                   
  types.ts         |       0 |        0 |       0 |       0 |                   
  auth.ts          |     100 |      100 |     100 |     100 |                   
  auth.ts          |     100 |       60 |     100 |     100 | 8,12              
  bookings.ts      |     100 |      100 |     100 |     100 |                   
  events.ts        |     100 |    86.66 |     100 |     100 | 25-26             
  params.ts        |     100 |      100 |     100 |     100 |                   
  authService.ts   |     100 |    76.66 |      90 |     100 | 32-34,38-40,58-59 
  ...ingService.ts |     100 |    97.05 |    87.5 |     100 | 38                
  eventService.ts  |     100 |    93.15 |   94.73 |     100 | 37,66,141-143     
```

