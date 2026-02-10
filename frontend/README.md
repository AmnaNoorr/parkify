# Smart City Parking – Frontend

React frontend for the Smart City Parking API. Covers all API endpoints: auth, facilities, spaces, search, reservations, sessions, violations, and analytics.

## Setup

1. Install dependencies:
   ```bash
   cd frontend && npm install
   ```

2. Ensure the backend is running on `http://localhost:5000` (or set Vite proxy in `vite.config.js`).

3. Start the dev server:
   ```bash
   npm run dev
   ```
   App runs at `http://localhost:3000`.

## Build

```bash
npm run build
npm run preview   # preview production build
```

## Features

- **Auth**: Login, register, profile (with role: city_planner, facility_manager, enforcement_officer, driver).
- **Facilities**: List, create, edit, delete, view stats; search nearby.
- **Spaces**: List by facility, create, update status, bulk status, delete.
- **Search**: Parking search (lat/lng/radius); nearby facilities.
- **Reservations**: List user reservations, create, cancel, check-in.
- **Sessions**: List user sessions, start session.
- **Violations**: List, report, view detail, update status, appeal; stats, hotspots, repeat offenders.
- **Analytics**: Dashboard, occupancy, revenue, facility performance (for city_planner / facility_manager).

All requests use the stored JWT (Bearer) after login. Run the backend seed script to create test users and data.
