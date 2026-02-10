# Problem 4: Smart City Parking & Traffic Management Hub — Implementation Guide

## Overview

Build an intelligent **citywide parking and traffic system** with real-time availability, dynamic pricing, violation detection, and predictive demand. Serves **city admin**, **parking operators**, **enforcement officers**, and **drivers** (PWA).

---

## 1. Multi-Tenant Smart City Architecture (9 pts)

### Concept
- **Tenants**: City Administration (all zones), Parking Operators (individual facilities), Enforcement Agency (wardens, tow).
- **Roles**: City Planner / Traffic Controller, Parking Facility Manager, Enforcement Officer, Driver / Citizen.
- **Zones**: Residential, Commercial, Hospital, Event; dynamic zones for special events; cross-zone (e.g. resident permits).

### Implementation

**Data model**
- `tenants`: id, name, type (city_admin | parking_operator | enforcement), settings.
- `users`: id, email, tenant_id, role, facility_ids (for operators — which facilities they manage).
- `zones`: id, tenant_id (city), name, type (residential | commercial | hospital | event), boundaries (geo polygon or area_id), resident_permit_rules.
- **Cross-zone**: Permit type (e.g. resident) with allowed_zone_ids; check at reservation/violation time.

**RBAC**
- City Planner: all zones, analytics, pricing rules, enforcement stats.
- Facility Manager: only their facilities (spaces, occupancy, reservations, revenue).
- Enforcement Officer: violations in assigned zone, issue tickets, view history.
- Driver: search, reserve, pay, own sessions, wallet.

**Tech**
- Resolve tenant from JWT; operators filter by `facility_id IN user.facility_ids`. Use row-level security or explicit filters on all queries.

---

## 2. Real-Time Parking Inventory & Availability System (13 pts)

### Concept
Catalog of every space; status (Available / Occupied / Reserved / Out-of-service); live updates; entry/exit logging; multi-level floor plans.

### Implementation

**Catalog**
- `facilities`: id, tenant_id, zone_id, name, type (street | multi_story | underground | surface_lot), address, lat, lng, total_capacity, operating_hours, payment_methods, amenities (car_wash, valet, security), base_price_per_hour, dynamic_pricing_rules (JSON).
- `spaces`: id, facility_id, identifier (e.g. "A-12"), type (standard | ev_charging | disabled | covered), capabilities (height_clearance, etc.), floor_level (for multi-story).
- **Pricing**: Store base + rules (demand multiplier, time-of-day factor); compute at query time or in background job.

**Status**
- `space_status`: space_id, status (available | occupied | reserved | out_of_service), updated_at. Or single `current_status` per space with history in `occupancy_log`.
- **Time-series**: `occupancy_log`: space_id, status, timestamp (for historical patterns and ML). Write on every status change.

**Updates**
- **Manual**: Operator/attendant marks space via web (dropdown or floor plan click). API: `PATCH /spaces/:id/status`.
- **Entry/exit**: `sessions` table (see below); on check-in/check-out, update space status and write occupancy_log.
- **WebSocket**: Broadcast `space.updated` (facility_id, space_id, status) so driver app and map update in real time.

**Entry/exit logging**
- `sessions`: id, space_id, user_id (or vehicle_plate for anonymous), check_in_at, check_out_at, payment_status. Check-in → space occupied; check-out → space available (or reserved if next reservation exists).

**Facility details for API**
- Total capacity, current_occupied_count (count from space_status or sessions where check_out_at IS NULL), available_count, operating_hours, payment_methods, amenities, avg_turnover_rate (computed from history).

**Multi-level floor plan**
- `facility_floors`: facility_id, level, svg_or_image_url, elements (JSON: shapes/positions per space). Frontend: SVG or image with overlaid clickable areas; color by status (green/yellow/red). Click space → details + reserve.

---

## 3. Intelligent Search, Filtering & Routing (10 pts)

### Concept
Search by location; filter by distance, price, availability, type, amenities; sort; route to parking + alternatives.

### Implementation

**Search**
- **By location**: Address or landmark → geocode (e.g. Mapbox/Google); or lat/lng. Query facilities within radius (PostGIS `ST_DWithin` or haversine).
- **Filters**: distance_from_destination (km), price_range (min/max per hour or day), availability (immediate | within_15_min — from demand prediction or current), facility_type, amenities (EV, disabled, covered).
- **Sort**: price, distance, availability_probability, rating (if you have ratings).
- **Pagination**: Cursor or offset for 10,000+ spaces; return facilities first, then spaces per facility.

**Recommendations (multi-criteria)**
- "Cheapest nearby" (within 500 m, sort by price).
- "Guaranteed availability" (pre-reserve only, or filter current available > 0).
- "Fastest to park" (consider traffic — use routing API ETA; sort by ETA).

**Routing**
- Directions from current location to chosen facility (Mapbox/Google Directions). Show ETA, walking distance from facility to destination (optional waypoint).
- **Alternative**: If first choice fills en route, suggest next best (e.g. same route, next facility).

**API**
- `GET /parking/search?lat=&lng=&radius=&filters=&sort=&page=&limit=`

---

## 4. Dynamic Pricing & Reservation System (10 pts)

### Concept
Demand-based pricing; surge/off-peak; early bird; reservations with hold and cancellation; payment integration.

### Implementation

**Pricing algorithm**
- `price = base_rate × demand_multiplier × time_of_day_factor`.
- **Demand multiplier**: From current or predicted occupancy (e.g. 0.8 if &lt;50% full, 1.2 if &gt;80%).
- **Time of day**: Rush hour higher; off-peak lower (configurable per zone/facility).
- **Surge**: Events, concerts — increase for specific time windows (store in `dynamic_pricing_rules`).
- **Early bird**: Book 2+ hours ahead → discount (e.g. 10% off). Apply at reservation time.
- **Rules**: First hour flat, then hourly; daily/weekly pass (fixed price). Resident permits: exempt or reduced (check user permit).

**Reservation**
- `reservations`: id, space_id (optional — or facility_id for “any space”), user_id, start_time, end_time, status (pending | confirmed | cancelled | no_show), price_at_booking, payment_intent_id.
- **Hold**: Reserve up to 7 days ahead; **grace**: 15 minutes after scheduled arrival to check in or reservation is released.
- **Cancellation**: Policy (e.g. free until 1 hour before); refund via Stripe; **no-show**: mark no_show, optional penalty (fee or block).

**Payment**
- **Stripe (or PayPal) sandbox**: Create PaymentIntent on reserve; confirm on check-in or at booking. Support hourly, exit-based (pay on leave), subscription (monthly pass).
- **Check-in**: Driver self-check-in (scan QR at space or confirm in app) or attendant marks check-in in web portal. Link session to reservation.
- **Receipts**: Generate PDF/email with session details and amount.

**Wallet (optional)**
- `wallets`: user_id, balance. Top-up via Stripe; deduct on payment. Transaction history in `wallet_transactions`.

---

## 5. Violation Detection & Enforcement Module (10 pts)

### Concept
Overstay, no-permit, disabled-spot misuse, no-parking zone, payment evasion; e-challan with photo; appeals; analytics.

### Implementation

**Violation types**
- Overstay (parked beyond paid time), no-permit in restricted zone, disabled spot misuse, fire lane / no-parking, payment evasion.
- Store as enum or `violation_types` table with code and label.

**Reporting**
- **Manual**: Officer selects type, location (facility/space or lat/lng), timestamp, **photo upload**. **License plate**: Manual entry or **OCR** (see required section).
- **Overstay alert**: Background job or real-time: when session end_time passed and no check-out, flag; optionally notify officer or auto-create violation draft.

**E-challan**
- `violations`: id, type, vehicle_plate, facility_id/space_id, location_lat_lng, photo_url, reported_at, reported_by (officer_id), status (pending | verified | paid | appealed | rejected).
- Generate e-challan (PDF) with photo, location, timestamp, amount. Send email/SMS to owner (lookup by plate if linked, or send to payment portal link with token).

**Workflow**
- Officer issues → status pending. Supervisor verifies → verified. Owner pays via payment portal → paid. Or owner **appeals** → appeal_review → accepted (rejected) or rejected (pay).

**Enforcement app (web PWA)**
- Map of violations in officer’s zone; list view; form: plate (manual or OCR), type, photo, location. Issue ticket; view history.

**Analytics**
- Hotspot heatmap (where violations happen most); repeat offenders (same plate, multiple violations); revenue from fines dashboard. Use aggregated queries + map layer.

---

## 6. Interactive City-Wide Parking Map (8 pts)

### Concept
Map with all facilities; markers by availability; clusters; filters; route; heatmap; “park here”.

### Implementation

**Base map**
- Google Maps or Mapbox. Center on city or user location.

**Markers**
- One per facility (or cluster when zoomed out). **Color**: e.g. green (many available), yellow (few), red (full). Popup: name, available count, price, link to reserve.

**Clustering**
- Use map library’s clustering (e.g. Mapbox GL cluster) for dense areas; on click zoom or show list.

**Real-time**
- Subscribe to WebSocket for facility/space updates; update marker color and popup without full reload.

**Interactions**
- Click marker → facility details + “Reserve” / “Navigate”.
- **Route**: From current location to facility (driving); optional “walking distance to destination” (destination as waypoint).
- **Filters**: Toggle by type, price, amenities; filter markers and list.
- **Heatmap layer**: Parking demand intensity (from occupancy or predictions); color gradient overlay.

**User location**
- Geolocation; “Nearby parking” within radius; “Park here” = navigate to closest available (or top recommendation). **Save parked car**: User taps “I parked here” → save lat/lng and facility/space; later “Navigate to my car”.

---

## 7. Driver Dashboard & Mobile PWA (10 pts)

### Concept
PWA for drivers: offline saved locations, push for expiry, install prompt, sessions, history, wallet, extend/pay/check-in.

### Implementation

**PWA**
- **Manifest**: name, icons, start_url, display standalone. **Service worker**: Cache app shell; cache API responses for saved locations and active session (offline view).
- **Offline**: Saved parking list and “current session” (if any) readable offline; actions (extend, pay) queue and sync when online (Background Sync).
- **Install prompt**: `beforeinstallprompt` → show “Add to home screen”.
- **Push**: “Parking expires in 15 minutes” — backend sends push when session end approaches (e.g. cron + web-push).

**Dashboard**
- **Active session**: Current parking (facility, space, end time, remaining time). Buttons: Extend, Pay (if unpaid), Navigate to car.
- **History**: Past sessions with receipts (link to PDF or email).
- **Saved locations**: Favorites (facility or space); list + map; offline available.
- **Upcoming reservations**: List with countdown; cancel or “Navigate”.

**Quick actions**
- **Extend**: New end time → recalc price → pay (Stripe or wallet).
- **Pay**: For current session (if exit-based pricing) or unpaid reservation.
- **Check-in**: Scan QR at space (decode → space_id) or manual “I’m here”; POST check-in → create/update session, set space occupied.
- **Report issue**: Form (facility, description, photo); store in `reports` table.

**Wallet**
- Stored payment methods (Stripe Customer); add balance (top-up); transaction history. Show balance in dashboard.

---

## 8. Admin Analytics & Reporting Dashboard (5 pts)

### Concept
City-wide and per-facility metrics; charts; export; enforcement stats.

### Implementation

**Metrics**
- **City**: Total spaces, occupied count, revenue (hourly/daily breakdown), peak demand hours/zones, average duration by zone.
- **Facility**: Occupancy rate over time (daily/weekly/monthly), revenue per facility, turnover (sessions per space per day), utilization %.
- **Enforcement**: Violations by type/zone, fine collection rate, repeat offender count.

**Visualization**
- Charts: line (occupancy over time), bar (revenue by facility), pie (violations by type). Use Chart.js or Recharts.
- **Comparative**: Compare facilities or zones side by side.

**Export**
- PDF report (e.g. jsPDF + chart images) or CSV (raw data). **Scheduled reports**: Cron to generate and email weekly/monthly to admins.

---

## 9. License Plate Recognition (OCR) — Required

### Concept
Officer captures photo; OCR extracts plate; auto-fill in violation form.

### Implementation

**Client-side**
- **Tesseract.js** or **TensorFlow.js** (e.g. object detection + OCR). Prefer Tesseract for simplicity.
- **Capture**: Mobile camera via `getUserMedia`; capture frame or file input.
- **Preprocess**: Resize, grayscale, binarization (threshold), noise reduction (optional) to improve OCR. Canvas or simple image pipeline.
- **OCR**: Run Tesseract on region of interest (crop to plate area if using detection) or full image. Get text string.
- **Validation**: Regex for regional plate format (e.g. ABC-1234); highlight if invalid; allow manual edit.
- **Integration**: Auto-fill license_plate field in violation form; submit with photo and plate.

**Fallback**
- If OCR fails or low confidence, officer can type manually.

---

## AI/ML Integration (20 pts)

### 1. Parking Demand Prediction (8 pts)

- **Goal**: Forecast occupancy/demand for next 24–48 hours.
- **Features**: Historical occupancy (hourly, past 6 months from occupancy_log), day_of_week, time_of_day, month, local_events (binary or count), weather (rain, snow, temp from OpenWeatherMap), traffic_level (if available), holiday.
- **Model**: Time-series — LSTM (TensorFlow.js or Python), or simpler: ARIMA/Prophet (Python), or rolling average + seasonality in JS.
- **Output**: Predicted occupancy or demand score per facility/zone per hour. **Accuracy**: Target MAPE &lt;15%.
- **Use**: Dynamic pricing input; “Reserve now — high demand tomorrow”; identify zones needing more capacity.
- **Update**: Retrain or re-run prediction hourly with new data.

---

### 2. Optimal Parking Recommendation Engine (6 pts)

- **Goal**: Recommend best parking for user: balance cost, walking distance, search time, availability, preference.
- **Multi-objective**: Score = w1×cost + w2×walking_distance + w3×(1/availability_probability) + …; minimize score. Or Pareto-style “cheapest within 5 min walk”.
- **Personalization**: Learn from past behavior (e.g. user often picks cheapest vs. closest); store in user_preferences or derive from history. “Frequently used” facilities get a boost.
- **Context**: Destination type (shopping → longer stay), trip purpose (business → closer), time constraint (late → prefer guaranteed availability). Use destination or session length if available.
- **Implementation**: Rule-based scoring with weights; optional simple ML (e.g. learned weights from clicks/reservations). Output: ranked list of facilities/spaces.

---

### 3. Traffic Flow & Congestion Prediction (6 pts)

- **Goal**: Predict congestion caused by “cruising for parking”; suggest routes and parking on less congested approaches.
- **Idea**: Correlate historical parking unavailability with traffic (e.g. from routing API or historical speeds). Routes with low availability → more cruising → higher congestion.
- **Model**: Per segment or zone: predict “congestion level” from occupancy, time, events. Or use external API (e.g. Google Traffic) if available.
- **Use**: Suggest parking on less congested approach; alert “high traffic near X facility”; recommend alternative facility to reduce search traffic.
- **Integration**: In routing step, prefer facilities that don’t lie on high-cruising corridors; show “Less traffic” badge.

---

## Deployment & Production (5 pts)

- **Multi-region**: Optional for global cities; at least single-region with CDN for static assets.
- **Database**: Geospatial indexes (PostGIS) for location queries; index on facility_id, space_id, time ranges.
- **WebSocket**: Connection pooling for 10,000+ concurrent users (e.g. Redis adapter for Socket.io).
- **Caching**: Edge cache for availability (short TTL, e.g. 30 s); Redis for session and hot data.
- **Rate limiting**: Per user or IP on search and reserve APIs.
- **Monitoring**: Dashboard for occupancy, revenue, violations; alerts on errors and latency.
- **Mobile**: Lighthouse &gt;90 on mobile; lazy load map and heavy components.
- **Progressive enhancement**: Basic search (by address/list) works without JS where possible.
- **GDPR**: Privacy policy, data handling, consent for location and push.

---

## Suggested Tech Stack (Problem 4)

| Layer       | Options |
|------------|---------|
| Frontend   | React/Next.js, Tailwind, Mapbox GL or Google Maps, PWA (Workbox/Vite PWA) |
| Backend    | Node (Nest/Express), WebSockets (Socket.io) |
| DB         | PostgreSQL + PostGIS (Supabase/Railway) or MongoDB with geospatial |
| Auth       | JWT + role; optional Supabase Auth / Clerk |
| Payments   | Stripe (sandbox) |
| OCR        | Tesseract.js |
| ML         | TensorFlow.js (LSTM) or Python (Prophet/XGBoost) for demand; scoring in JS |
| Deployment | Vercel/Netlify + Railway/Render, GitHub Actions |

---

## Implementation Order (5 hours)

| Phase | Time   | Focus |
|-------|--------|--------|
| 1     | 30 min | Repo, stack, DB schema (facilities, spaces, sessions, reservations, violations, users), auth + RBAC |
| 2     | 1 hr   | Backend: facilities CRUD, space status, search API, reservations, Stripe sandbox, WebSocket broadcast |
| 3     | 1.5 hr | Frontend: map (markers, popup, filters), search + filters + sort, reserve flow, driver dashboard (active session, history) |
| 4     | 1 hr   | Enforcement: violation form, camera + Tesseract.js OCR, plate validation, e-challan PDF; PWA (manifest, SW, install, offline saved locations, push for expiry) |
| 5     | 45 min | Demand prediction (simple model or heuristic + chart); recommendation scoring; admin dashboard (occupancy, revenue, violations) |
| 6     | 30 min | Deploy (Vercel + Railway), env, health check, README, test credentials |

---

## Quick Start Commands

```bash
# Frontend (Vite + React)
npm create vite@latest parking-app -- --template react
cd parking-app
npm install react-router-dom mapbox-gl @stripe/stripe-js tesseract.js workbox-window

# Backend
mkdir backend && cd backend
npm init -y
npm install express cors dotenv stripe socket.io pg @supabase/supabase-js

# Optional: PWA plugin for Vite
npm install -D vite-plugin-pwa
```

---

## README Checklist (for judges)

- Team name, members, roles
- Problem 4 — Smart City Parking & Traffic Management Hub
- Setup: clone, `npm install`, env vars, `npm run dev`
- Stack: Frontend, Backend, DB, Map, PWA, OCR, ML
- Features: [ ] Multi-tenant [ ] Real-time availability [ ] Search & map [ ] Reservations & payments [ ] Violations & OCR [ ] PWA [ ] Demand prediction [ ] Recommendations [ ] Deployed
- Admin/test credentials
- Known limitations
- AI/ML: model type, features, how trained (e.g. synthetic data, MAPE)

You’re set to build Problem 4 end-to-end with this guide. If you share your chosen stack (e.g. Next.js + Supabase), the next step can be a concrete project structure and first API list.
