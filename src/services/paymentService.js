const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

async function createPaymentIntent(amount, metadata = {}) {
  const num = Number(amount) || 0;
  const amountCents = num < 1000 ? Math.round(num * 100) : Math.round(num);
  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountCents,
    currency: 'usd',
    metadata: Object.fromEntries(Object.entries(metadata).map(([k, v]) => [k, String(v)])),
  });
  return { ...paymentIntent, client_secret: paymentIntent.client_secret };
}

async function confirmPayment(paymentIntentId) {
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
  return paymentIntent.status === 'succeeded';
}

async function refundPayment(paymentIntentId, amount) {
  const amountCents = Math.round(Number(amount) || 0);
  const refund = await stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: amountCents,
  });
  return refund;
}

async function createCustomer(email, name = '') {
  const customer = await stripe.customers.create({ email, name });
  return customer;
}

module.exports = {
  createPaymentIntent,
  confirmPayment,
  refundPayment,
  createCustomer,
};
