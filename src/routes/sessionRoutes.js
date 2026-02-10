const router = require('../utils/router');
const sessionController = require('../controllers/sessionController');
const { authenticate } = require('../middleware/auth');

router.post('/api/sessions', authenticate, sessionController.create);
router.get('/api/sessions/active', authenticate, sessionController.getActive);
router.get('/api/sessions/user', authenticate, sessionController.getUserSessions);
router.post('/api/sessions/:id/checkout', authenticate, sessionController.checkOut);
router.post('/api/sessions/:id/extend', authenticate, sessionController.extend);
