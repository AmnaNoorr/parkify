# Parkify

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=111827)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-010101?logo=socketdotio&logoColor=white)](https://socket.io/)
[![License: ISC](https://img.shields.io/badge/License-ISC-3b82f6.svg)](https://opensource.org/licenses/ISC)

Parkify is a full-stack Smart City Parking and Traffic Management platform designed for multi-tenant city operations. It supports real-time parking inventory, reservations and sessions, violation workflows, analytics dashboards, and AI-assisted modules (demand prediction, recommendations, and traffic insights).

## Contents

- [Overview](#overview)
- [Core Capabilities](#core-capabilities)
- [Architecture](#architecture)
- [Quick Architecture Diagram](#quick-architecture-diagram)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Seed Data and Demo Accounts](#seed-data-and-demo-accounts)
- [Scripts](#scripts)
- [API and Product Documentation](#api-and-product-documentation)
- [Real-Time Events (Socket.IO)](#real-time-events-socketio)
- [Deployment Notes](#deployment-notes)
- [Troubleshooting](#troubleshooting)
- [License](#license)

## Overview

Parkify is built to serve multiple stakeholders in one system:

- City planners and administrators
- Parking operators and attendants
- Enforcement officers
- Drivers/citizens

The platform combines operational management (facilities, spaces, reservations, sessions) with intelligence and oversight (violation analytics, demand forecasting, recommendation ranking, and congestion reporting).

## Core Capabilities

- Multi-tenant role-based access control (RBAC)
- Facility and space management with status updates
- Real-time availability updates via Socket.IO
- Intelligent parking search and nearby discovery
- Reservation lifecycle with Stripe payment intent support
- Session check-in/check-out and extension handling
- Violation reporting, payment, appeals, hotspots, and repeat-offender analysis
- City/facility analytics dashboards (occupancy, revenue, performance)
- ML modules for demand prediction, recommendations, and traffic insights
- Frontend support for map interactions and license plate OCR workflow

## Architecture

Parkify uses a decoupled frontend/backend architecture with a shared API contract and real-time event channels.

## Quick Architecture Diagram

```mermaid
flowchart LR
	Driver[Driver App\nReact + Vite] -->|REST /api| API[Node.js API\nCustom Router + JWT]
	Ops[Operator & Admin Portal\nReact + Vite] -->|REST /api| API
	Officer[Enforcement Interface\nReact + OCR Flow] -->|REST /api| API

	API --> DB[(MongoDB\nMongoose Models)]
	API --> Stripe[(Stripe\nPayments + Webhooks)]
	API --> Cloudinary[(Cloudinary\nViolation Images)]

	API -->|Socket.IO| Realtime[Realtime Channel\nFacility Rooms]
	Realtime --> Driver
	Realtime --> Ops

	API --> Jobs[Cron Jobs\nOverstay, No-show, Logs]
	Jobs --> DB
```

### Backend

- Runtime: Node.js with a custom HTTP router (no Express)
- Database: MongoDB with Mongoose models
- Auth: JWT Bearer tokens
- Realtime: Socket.IO room-based facility channels
- Scheduled processing: node-cron jobs for overstay detection, reservation expiry, and occupancy logging
- Integrations: Stripe (payments/webhooks), Cloudinary (violation image upload)

### Frontend

- React 18 + Vite
- React Router for protected and role-based routes
- Leaflet for map-based pages
- Tesseract.js integration for license plate OCR flow

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Mongoose, JWT, Socket.IO, Stripe, Cloudinary, node-cron |
| Frontend | React, Vite, React Router, Leaflet, Tesseract.js |
| Database | MongoDB |
| Tooling | nodemon, ESLint |

## Repository Structure

```text
parkify/
├── src/                      # Backend source
│   ├── config/
│   ├── controllers/
│   ├── jobs/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── utils/
│   └── websocket/
├── frontend/                 # React + Vite frontend
│   ├── public/
│   └── src/
├── API_ENDPOINTS.md
├── POSTMAN_REQUESTS.md
├── PROBLEM_4_IMPLEMENTATION_GUIDE.md
├── PROBLEM_ANALYSIS.md
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- MongoDB instance (local or cloud)
- Stripe account keys (for payment flows)
- Cloudinary credentials (for image upload flows)

### 1) Install dependencies

From project root:

```bash
npm install
cd frontend && npm install
```

### 2) Configure backend environment

Create a `.env` file in the project root.

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/parkify
JWT_SECRET=replace_with_secure_secret

# Stripe (required for reservation/violation payment workflows)
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# Cloudinary (required for violation photo upload workflows)
# Option A: separate keys
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Option B: single URL
# CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
```

### 3) Run backend

From project root:

```bash
npm run dev
```

Backend default URL: `http://localhost:5000`

Health check:

```bash
curl http://localhost:5000/health
```

### 4) Run frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

Frontend default URL: `http://localhost:3000`

Note: `frontend/vite.config.js` proxies `/api` and `/health` to `http://localhost:5000` during local development.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | No | API port (defaults to `5000`) |
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes (recommended) | Secret used to sign and verify JWT tokens |
| `STRIPE_SECRET_KEY` | Yes for payments | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Yes for webhooks | Stripe webhook signature secret |
| `CLOUDINARY_CLOUD_NAME` | Yes for uploads* | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes for uploads* | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes for uploads* | Cloudinary API secret |
| `CLOUDINARY_URL` | Alternative for uploads* | Single URL form of Cloudinary credentials |

`*` Provide either `CLOUDINARY_URL`, or the separate Cloudinary key variables.

## Seed Data and Demo Accounts

Populate sample tenants, zones, facilities, spaces, users, reservations, sessions, violations, and occupancy logs:

```bash
npm run seed
```

Demo credentials created by seed script:

- `planner@city.gov / password123` (city_planner)
- `manager@parking.op / password123` (facility_manager)
- `officer@enforcement.gov / password123` (enforcement_officer)
- `driver1@test.com / password123` (driver)

## Scripts

### Root (backend)

| Script | Command | Purpose |
|---|---|---|
| `dev` | `nodemon src/utils/server.js` | Start backend in watch mode |
| `start` | `node src/utils/server.js` | Start backend in production mode |
| `seed` | `node src/scripts/seed.js` | Seed database with demo data |

### Frontend

| Script | Command | Purpose |
|---|---|---|
| `dev` | `vite` | Start frontend dev server |
| `build` | `vite build` | Build production bundle |
| `preview` | `vite preview` | Preview production build locally |

## API and Product Documentation

- Detailed endpoint reference: [API_ENDPOINTS.md](API_ENDPOINTS.md)
- Postman-ready request list: [POSTMAN_REQUESTS.md](POSTMAN_REQUESTS.md)
- Functional implementation guide: [PROBLEM_4_IMPLEMENTATION_GUIDE.md](PROBLEM_4_IMPLEMENTATION_GUIDE.md)
- Analysis notes: [PROBLEM_ANALYSIS.md](PROBLEM_ANALYSIS.md)

## Real-Time Events (Socket.IO)

Room model is facility-scoped.

- Client subscribe: `join-facility` with `facilityId`
- Client unsubscribe: `leave-facility` with `facilityId`
- Server event: `space-updated`
- Server event: `facility-updated`

## Deployment Notes

- Frontend includes a Vercel rewrite config in `frontend/vercel.json` for SPA routing.
- Frontend API calls are relative (`/api/...`). In production, deploy behind the same domain (or configure a reverse proxy) so `/api` resolves to the backend service.
- Ensure MongoDB, Stripe, and Cloudinary secrets are configured in your hosting environment.

## Troubleshooting

- `401 Not authorized`: verify token in `Authorization: Bearer <token>` and ensure `JWT_SECRET` matches token issuer.
- `Invalid JSON body`: backend expects valid JSON for non-multipart POST/PUT/PATCH routes.
- Stripe webhook verification errors: validate raw body forwarding and `STRIPE_WEBHOOK_SECRET` value.
- Missing images for violations: check Cloudinary credentials and upload permissions.

## License

ISC
