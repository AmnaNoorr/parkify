const router = require('../utils/router');
const reservationController = require('../controllers/reservationController');
const { authenticate } = require('../middleware/auth');

router.post('/api/reservations', authenticate, reservationController.create);
router.get('/api/reservations/user', authenticate, reservationController.getUserReservations);
router.get('/api/reservations/upcoming', authenticate, reservationController.getUpcoming);
router.post('/api/reservations/:id/confirm', authenticate, reservationController.confirm);
router.post('/api/reservations/:id/cancel', authenticate, reservationController.cancel);
router.post('/api/reservations/:id/checkin', authenticate, reservationController.checkIn);
