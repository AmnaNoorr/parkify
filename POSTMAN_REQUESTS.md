# Postman – Request list for Smart City Parking API

Base URL: `http://localhost:5000`

---

## GET (no body)

| Description | Method | URL |
|-------------|--------|-----|
| Root / API info | GET | `http://localhost:5000/` |
| Health check | GET | `http://localhost:5000/health` |
| List facilities | GET | `http://localhost:5000/api/facilities` |
| List facilities (paginated) | GET | `http://localhost:5000/api/facilities?page=1&limit=10` |
| Search nearby | GET | `http://localhost:5000/api/facilities/search/nearby?lat=33.6844&lng=73.0479&radius=5` |
| Facility by ID | GET | `http://localhost:5000/api/facilities/FACILITY_ID` |
| Facility stats | GET | `http://localhost:5000/api/facilities/FACILITY_ID/stats` |
| Space by ID | GET | `http://localhost:5000/api/spaces/SPACE_ID` |
| Spaces by facility | GET | `http://localhost:5000/api/facilities/FACILITY_ID/spaces` |
| Search parking | GET | `http://localhost:5000/api/search/parking?lat=33.6844&lng=73.0479&radius=5&page=1&limit=20` |
| Recommendations | GET | `http://localhost:5000/api/search/recommendations?lat=33.6844&lng=73.0479` |
| User reservations | GET | `http://localhost:5000/api/reservations/user?vehiclePlate=ABC1234` |
| Upcoming reservations | GET | `http://localhost:5000/api/reservations/upcoming` |
| Active session | GET | `http://localhost:5000/api/sessions/active?spaceId=SPACE_ID` |
| User sessions | GET | `http://localhost:5000/api/sessions/user?vehiclePlate=ABC1234&limit=10` |
| List violations | GET | `http://localhost:5000/api/violations` |
| Violations (paginated) | GET | `http://localhost:5000/api/violations?page=1&limit=20` |
| Violation by ID | GET | `http://localhost:5000/api/violations/VIOLATION_ID` |
| Violation stats | GET | `http://localhost:5000/api/violations/stats` |
| Violation hotspots | GET | `http://localhost:5000/api/violations/hotspots?startDate=2026-01-01&endDate=2026-02-10` |
| Repeat offenders | GET | `http://localhost:5000/api/violations/repeat-offenders?minViolations=3` |
| Analytics occupancy | GET | `http://localhost:5000/api/analytics/occupancy?facilityId=FACILITY_ID&startDate=2026-01-01&endDate=2026-02-10` |
| Analytics revenue | GET | `http://localhost:5000/api/analytics/revenue` |
| Analytics dashboard | GET | `http://localhost:5000/api/analytics/dashboard` |
| Facility performance | GET | `http://localhost:5000/api/analytics/facility/FACILITY_ID/performance?period=30d` |

---

## POST (with JSON body)

**1. Create facility**  
- Method: **POST**  
- URL: `http://localhost:5000/api/facilities`  
- Headers: `Content-Type: application/json`  
- Body (raw JSON):

```json
{
  "tenant": "TENANT_OBJECT_ID",
  "zone": "ZONE_OBJECT_ID",
  "name": "Downtown Parking",
  "type": "surface_lot",
  "address": "123 Main St",
  "location": { "coordinates": [73.0479, 33.6844] },
  "totalCapacity": 50,
  "basePricePerHour": 2.5
}
```

**2. Create space**  
- Method: **POST**  
- URL: `http://localhost:5000/api/spaces`  
- Body:

```json
{
  "facilityId": "FACILITY_OBJECT_ID",
  "identifier": "A-01",
  "type": "standard",
  "floorLevel": 0
}
```

**3. Create reservation**  
- Method: **POST**  
- URL: `http://localhost:5000/api/reservations`  
- Body:

```json
{
  "facilityId": "FACILITY_OBJECT_ID",
  "vehiclePlate": "ABC1234",
  "startTime": "2026-02-15T09:00:00.000Z",
  "endTime": "2026-02-15T12:00:00.000Z",
  "priceAtBooking": 10
}
```

**4. Confirm reservation**  
- Method: **POST**  
- URL: `http://localhost:5000/api/reservations/RESERVATION_ID/confirm`  
- Body:

```json
{
  "paymentIntentId": "pi_xxx"
}
```

**5. Cancel reservation**  
- Method: **POST**  
- URL: `http://localhost:5000/api/reservations/RESERVATION_ID/cancel`  
- Body (optional):

```json
{
  "refundAmount": 5
}
```

**6. Check-in reservation**  
- Method: **POST**  
- URL: `http://localhost:5000/api/reservations/RESERVATION_ID/checkin`  
- Body: `{}` or leave empty

**7. Create session (start parking)**  
- Method: **POST**  
- URL: `http://localhost:5000/api/sessions`  
- Body:

```json
{
  "spaceId": "SPACE_OBJECT_ID",
  "vehiclePlate": "ABC1234"
}
```

**8. Check-out session**  
- Method: **POST**  
- URL: `http://localhost:5000/api/sessions/SESSION_ID/checkout`  
- Body:

```json
{
  "pricePerHour": 2.5,
  "amountPaid": 10
}
```

**9. Extend session**  
- Method: **POST**  
- URL: `http://localhost:5000/api/sessions/SESSION_ID/extend`  
- Body:

```json
{
  "additionalMinutes": 60,
  "additionalPayment": 2.5
}
```

**10. Report violation (JSON)**  
- Method: **POST**  
- URL: `http://localhost:5000/api/violations`  
- Body:

```json
{
  "type": "overstay",
  "vehiclePlate": "ABC1234",
  "facilityId": "FACILITY_OBJECT_ID",
  "reportedBy": "Officer1",
  "fineAmount": 50,
  "notes": "Overstay 30 min"
}
```

**11. Update violation status**  
- Method: **PATCH**  
- URL: `http://localhost:5000/api/violations/VIOLATION_ID/status`  
- Body:

```json
{
  "status": "verified",
  "notes": "Verified by supervisor"
}
```

**12. Violation payment**  
- Method: **POST**  
- URL: `http://localhost:5000/api/violations/VIOLATION_ID/payment`  
- Body:

```json
{
  "paymentIntentId": "pi_xxx"
}
```

**13. File appeal**  
- Method: **POST**  
- URL: `http://localhost:5000/api/violations/VIOLATION_ID/appeal`  
- Body:

```json
{
  "appealReason": "Paid on time, system error"
}
```

**14. Bulk update space status**  
- Method: **PATCH**  
- URL: `http://localhost:5000/api/spaces/bulk-status`  
- Body:

```json
{
  "spaceIds": ["SPACE_ID_1", "SPACE_ID_2"],
  "status": "out_of_service"
}
```

**15. Update single space status**  
- Method: **PATCH**  
- URL: `http://localhost:5000/api/spaces/SPACE_ID/status`  
- Body:

```json
{
  "status": "available"
}
```

---

## PUT

**Update facility**  
- Method: **PUT**  
- URL: `http://localhost:5000/api/facilities/FACILITY_ID`  
- Body (partial OK):

```json
{
  "name": "Updated Name",
  "basePricePerHour": 3
}
```

---

## DELETE

| Description | Method | URL |
|-------------|--------|-----|
| Delete facility | DELETE | `http://localhost:5000/api/facilities/FACILITY_ID` |
| Delete space | DELETE | `http://localhost:5000/api/spaces/SPACE_ID` |

---

## Order to test (create data first)

1. **GET** `/` and **GET** `/health`
2. Create **Tenant** and **Zone** in DB (or via a seed) to get IDs
3. **POST** `/api/facilities` (use tenant + zone IDs)
4. **GET** `/api/facilities` → copy one `_id` as FACILITY_ID
5. **POST** `/api/spaces` with that `facilityId`
6. **GET** `/api/facilities/FACILITY_ID/spaces` → copy a space `_id`
7. **POST** `/api/reservations` → get `clientSecret` (Stripe)
8. **POST** `/api/sessions` (spaceId + vehiclePlate)
9. **GET** `/api/sessions/active?spaceId=...`
10. **POST** `/api/violations` then **GET** `/api/violations`
11. **GET** `/api/analytics/dashboard`

Replace `FACILITY_ID`, `SPACE_ID`, `RESERVATION_ID`, `SESSION_ID`, `VIOLATION_ID`, `TENANT_OBJECT_ID`, `ZONE_OBJECT_ID` with real IDs from your MongoDB or from previous responses.
