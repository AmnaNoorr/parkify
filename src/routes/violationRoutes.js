const router = require('../utils/router');
const violationController = require('../controllers/violationController');
const { authenticate, authorize, checkTenantAccess } = require('../middleware/auth');

router.post('/api/violations', authenticate, authorize('enforcement_officer'), violationController.report);
router.get('/api/violations/stats', authenticate, checkTenantAccess, violationController.getStats);
router.get('/api/violations/hotspots', authenticate, checkTenantAccess, violationController.getHotspots);
router.get('/api/violations/repeat-offenders', authenticate, checkTenantAccess, violationController.getRepeatOffenders);
router.get('/api/violations/:id', authenticate, violationController.getById);
router.get('/api/violations', authenticate, checkTenantAccess, violationController.getAll);
router.patch('/api/violations/:id/status', authenticate, authorize('enforcement_officer', 'enforcement_supervisor'), checkTenantAccess, violationController.updateStatus);
router.post('/api/violations/:id/payment', authenticate, violationController.processPayment);
router.post('/api/violations/:id/appeal', authenticate, violationController.fileAppeal);
