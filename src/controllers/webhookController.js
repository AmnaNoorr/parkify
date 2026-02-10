const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Reservation = require('../models/Reservation');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function handleStripeWebhook(req, res) {
  const rawBody = req.rawBody;
  const sig = req.headers['stripe-signature'];
  if (!rawBody || !sig) {
    sendError(res, 400, 'Missing signature or body');
    return;
  }
  let event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    sendError(res, 400, `Webhook signature verification failed: ${err.message}`);
    return;
  }
  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        const reservationId = paymentIntent.metadata?.reservationId;
        if (reservationId) {
          const reservation = await Reservation.findById(reservationId);
          if (reservation && reservation.status === 'pending') {
            reservation.status = 'confirmed';
            reservation.stripePaymentIntentId = paymentIntent.id;
            await reservation.save();
          }
        }
        break;
      }
      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object;
        const reservationId = paymentIntent.metadata?.reservationId;
        if (reservationId) {
          const reservation = await Reservation.findById(reservationId);
          if (reservation) {
            console.log('Payment failed for reservation', reservationId, paymentIntent.last_payment_error?.message);
          }
        }
        break;
      }
      case 'charge.refunded': {
        console.log('Refund completed:', event.data.object.id);
        break;
      }
      default:
        break;
    }
    sendJSON(res, 200, { received: true });
  } catch (err) {
    sendError(res, 400, err.message);
  }
}

module.exports = { handleStripeWebhook };
