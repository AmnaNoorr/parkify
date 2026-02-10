# Smart City Parking – Backend

Pure Node.js backend for the Smart City Parking Management system (DevCon 2026 – Problem 4).

## Project structure (single root: `devcon/`)

```
devcon/
├── package.json
├── .env.example
├── .gitignore
├── README.md
├── PROBLEM_4_IMPLEMENTATION_GUIDE.md
├── PROBLEM_ANALYSIS.md
└── src/
    ├── server.js           # HTTP server entry
    ├── config/
    │   └── database.js
    ├── models/             # Mongoose models
    ├── routes/
    ├── controllers/
    ├── services/
    ├── middleware/
    ├── jobs/
    ├── utils/
    │   ├── router.js
    │   └── responseHelper.js
    └── websocket/
```

## Setup

1. Copy `.env.example` to `.env` and set `MONGO_URI` and other variables.
2. `npm install`
3. `npm run dev` (or `npm start`)

## Run

- **Dev:** `npm run dev` (nodemon)
- **Start:** `npm start` (node src/server.js)

Server runs on `PORT` (default 5000). `GET /health` returns `{ status: 'ok' }`.
