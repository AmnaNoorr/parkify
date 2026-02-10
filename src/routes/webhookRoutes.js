const router = require('../utils/router');
const webhookController = require('../controllers/webhookController');

router.post('/api/webhooks/stripe', webhookController.handleStripeWebhook);
