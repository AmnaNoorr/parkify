require('dotenv').config();
require('../models'); // Register all Mongoose models (Tenant, Zone, Facility, etc.) before any use
const http = require('http');
const router = require('./router');
const { sendJSON } = require('./responseHelper');
const connectDB = require('../config/database');
const { initializeSocket } = require('../websocket/socket');
const { startJobs } = require('../jobs');

connectDB();
startJobs();

router.get('/', (req, res) => {
  sendJSON(res, 200, {
    name: 'Smart City Parking API',
    version: '1.0',
    health: '/health',
    docs: 'See API_ENDPOINTS.md',
    endpoints: {
      auth: '/api/auth/register, /api/auth/login, /api/auth/profile',
      facilities: '/api/facilities',
      spaces: '/api/spaces',
      search: '/api/search/parking',
      reservations: '/api/reservations',
      sessions: '/api/sessions',
      violations: '/api/violations',
      analytics: '/api/analytics/dashboard',
      ml: '/api/ml/demand, /api/ml/recommendations, /api/ml/traffic',
    },
  });
});

router.get('/health', (req, res) => {
  sendJSON(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
});

require('../routes/authRoutes');
require('../routes/publicRoutes');
require('../routes/facilityRoutes');
require('../routes/spaceRoutes');
require('../routes/searchRoutes');
require('../routes/reservationRoutes');
require('../routes/sessionRoutes');
require('../routes/violationRoutes');
require('../routes/webhookRoutes');
require('../routes/analyticsRoutes');
require('../routes/zoneRoutes');
require('../routes/tenantRoutes');
require('../routes/mlRoutes');

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  router.handle(req, res).catch((err) => {
    if (!res.writableEnded) {
      res.setHeader('Content-Type', 'application/json');
      res.writeHead(500);
      res.end(JSON.stringify({ error: 'Internal Server Error' }));
    }
  });
});

initializeSocket(server);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
