const router = require('../utils/router');
const mlController = require('../controllers/mlController');
const { authenticate, authorize } = require('../middleware/auth');

/* ─── Demand Prediction — Admin only ─── */
router.get('/api/ml/demand', authenticate, authorize('city_planner'), mlController.getDemandPrediction);
router.get('/api/ml/demand/full', authenticate, authorize('city_planner'), mlController.getDemandFull);

/* ─── Recommendation Engine — Driver only ─── */
router.get('/api/ml/recommendations', authenticate, authorize('driver'), mlController.getRecommendations);
router.post('/api/ml/recommendations/select', authenticate, authorize('driver'), mlController.recordSelection);
router.get('/api/ml/recommendations/profile', authenticate, authorize('driver'), mlController.getUserProfile);

/* ─── Traffic Congestion — Any authenticated user ─── */
router.get('/api/ml/traffic', authenticate, mlController.getTrafficReport);
router.get('/api/ml/traffic/alerts', authenticate, mlController.getTrafficAlerts);
router.get('/api/ml/traffic/alternatives', authenticate, mlController.getAlternativeRoutes);
router.get('/api/ml/traffic/correlations', authenticate, mlController.getCorrelations);
