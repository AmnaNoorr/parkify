# Smart City Parking – API Endpoints

Base URL: `http://localhost:5000` (or your deployed URL)

---

## Root

| Method | Path | Description |
|--------|------|-------------|
| GET | `/` | API info and quick links to main endpoint groups. |

---

## Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check. Returns `{ status, timestamp }`. |

---

## Facilities

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/facilities` | Create facility (body: tenant, zone, name, type, address, location, totalCapacity, basePricePerHour, …). |
| GET | `/api/facilities` | List facilities. Query: `tenantId`, `zoneId`, `type`, `amenities`, `page`, `limit`. |
| GET | `/api/facilities/search/nearby` | Search nearby. Query: `lat`, `lng`, `radius`, `type`, `amenities`, `minPrice`, `maxPrice`. |
| GET | `/api/facilities/:id/stats` | Facility stats (spaces, occupancy, revenue). |
| GET | `/api/facilities/:id` | Get facility by ID. |
| PUT | `/api/facilities/:id` | Update facility (body: fields to update). |
| DELETE | `/api/facilities/:id` | Delete facility. |

---

## Spaces

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/spaces` | Create space (body: `facilityId`, identifier, type, capabilities, floorLevel, …). |
| PATCH | `/api/spaces/bulk-status` | Bulk update status (body: `spaceIds[]`, `status`). |
| GET | `/api/spaces/:id` | Get space by ID. |
| GET | `/api/facilities/:facilityId/spaces` | List spaces for facility. Query: `type`, `currentStatus`, `floorLevel`. |
| PATCH | `/api/spaces/:id/status` | Update space status (body: `status`). |
| DELETE | `/api/spaces/:id` | Delete space (fails if active session or upcoming reservation). |

---

## Search

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/search/parking` | Search parking. Query: `lat`, `lng`, `radius`, `filters` (JSON), `sort`, `page`, `limit`. |
| GET | `/api/search/recommendations` | Get recommendations. Query: `lat`, `lng`, `preferences` (JSON). |

---

## Reservations

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/reservations` | Create reservation (body: facilityId, spaceId?, vehiclePlate, startTime, endTime, priceAtBooking). Returns `clientSecret` for Stripe. |
| GET | `/api/reservations/user` | User reservations. Query: `vehiclePlate`, `status`. |
| GET | `/api/reservations/upcoming` | Upcoming confirmed. Query: `facilityId`. |
| POST | `/api/reservations/:id/confirm` | Confirm after payment (body: `paymentIntentId`). |
| POST | `/api/reservations/:id/cancel` | Cancel (body: `refundAmount` optional). |
| POST | `/api/reservations/:id/checkin` | Check in (creates session, within grace window). |

---

## Sessions (parking usage)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/sessions` | Start session (body: `spaceId`, `vehiclePlate`). |
| GET | `/api/sessions/active` | Active session for a space. Query: `spaceId`. |
| GET | `/api/sessions/user` | User sessions. Query: `vehiclePlate`, `limit`. |
| POST | `/api/sessions/:id/checkout` | Check out (body: `pricePerHour`, `stripePaymentIntentId`, `amountPaid`). |
| POST | `/api/sessions/:id/extend` | Extend (body: `additionalMinutes`, `additionalPayment`). |

---

## Violations

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/violations` | Report violation. JSON body or multipart (with `photo` file). Fields: type, vehiclePlate, facilityId?, spaceId?, reportedBy?, fineAmount, notes?, location?. |
| GET | `/api/violations/stats` | Violation stats. Query: `facilityId`, `startDate`, `endDate`. |
| GET | `/api/violations/hotspots` | Hotspots. Query: `startDate`, `endDate`. |
| GET | `/api/violations/repeat-offenders` | Repeat offenders. Query: `minViolations`. |
| GET | `/api/violations/:id` | Get violation by ID. |
| GET | `/api/violations` | List violations. Query: `status`, `type`, `facilityId`, `vehiclePlate`, `startDate`, `endDate`, `page`, `limit`. |
| PATCH | `/api/violations/:id/status` | Update status (body: `status`, `notes`). |
| POST | `/api/violations/:id/payment` | Record payment (body: `paymentIntentId`). |
| POST | `/api/violations/:id/appeal` | File appeal (body: `appealReason`). |

---

## Webhooks

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/webhooks/stripe` | Stripe webhook (raw body; verify with `Stripe-Signature`). |

---

## Analytics

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/analytics/occupancy` | Occupancy analytics. Query: `facilityId`, `startDate`, `endDate`. |
| GET | `/api/analytics/revenue` | Revenue analytics. Query: `facilityId`, `startDate`, `endDate`. |
| GET | `/api/analytics/dashboard` | City-wide dashboard. |
| GET | `/api/analytics/facility/:facilityId/performance` | Facility performance. Query: `period` (e.g. `7d`, `30d`, `90d`). |

---

## Route order (specific before parameterized)

- Facilities: `/search/nearby`, `/:id/stats` before `/:id`.
- Violations: `/stats`, `/hotspots`, `/repeat-offenders` before `/:id` and `/`.
- Sessions: `/active`, `/user` before `/:id`.
- Reservations: `/user`, `/upcoming` before `/:id`.
- Spaces: `/bulk-status` before `/:id`.

All responses are JSON. Errors: `{ success: false, error: "message" }`. Success: `{ success: true, ... }` (or direct data where noted).
