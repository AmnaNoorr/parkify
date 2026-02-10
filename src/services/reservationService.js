const Facility = require('../models/Facility');
const Space = require('../models/Space');
const Reservation = require('../models/Reservation');
const Session = require('../models/Session');
const spaceService = require('./spaceService');
const paymentService = require('./paymentService');

async function createReservation(reservationData) {
  const { facilityId, spaceId, vehiclePlate, startTime, endTime, priceAtBooking } = reservationData;
  const start = new Date(startTime);
  const end = new Date(endTime);
  const now = new Date();
  if (end <= start) throw new Error('endTime must be after startTime');
  if (start <= now) throw new Error('startTime must be in the future');

  const facility = await Facility.findById(facilityId);
  if (!facility) throw new Error('Facility not found');

  const price = priceAtBooking ?? 0;
  const payload = {
    facility: facilityId,
    vehiclePlate: (vehiclePlate || '').toUpperCase().trim(),
    startTime: start,
    endTime: end,
    priceAtBooking: price,
    status: 'pending',
  };

  if (spaceId) {
    const space = await Space.findOne({ _id: spaceId, facility: facilityId });
    if (!space) throw new Error('Space not found or does not belong to facility');
    const conflict = await Reservation.checkConflict(spaceId, start, end);
    if (conflict) throw new Error('Space not available for selected time');
    payload.space = spaceId;
  }

  const reservation = await Reservation.create(payload);
  try {
    const paymentIntent = await paymentService.createPaymentIntent(price, {
      reservationId: reservation._id.toString(),
      vehiclePlate: payload.vehiclePlate,
    });
    reservation.stripePaymentIntentId = paymentIntent.id;
    await reservation.save();
    return { ...reservation.toObject(), clientSecret: paymentIntent.client_secret };
  } catch (err) {
    await Reservation.findByIdAndDelete(reservation._id);
    throw err;
  }
}

async function confirmReservation(reservationId, paymentIntentId) {
  const reservation = await Reservation.findById(reservationId);
  if (!reservation) throw new Error('Reservation not found');
  const confirmed = await paymentService.confirmPayment(paymentIntentId);
  if (!confirmed) throw new Error('Payment not confirmed');
  reservation.status = 'confirmed';
  reservation.stripePaymentIntentId = paymentIntentId;
  await reservation.save();
  if (reservation.space) {
    await spaceService.updateSpaceStatus(reservation.space, 'reserved');
  }
  return reservation;
}

async function cancelReservation(reservationId, refundAmount = 0) {
  const reservation = await Reservation.findById(reservationId);
  if (!reservation) throw new Error('Reservation not found');
  const oneHourBefore = new Date(reservation.startTime.getTime() - 60 * 60 * 1000);
  if (new Date() > oneHourBefore) throw new Error('Cancellation not allowed within 1 hour of start');
  if (refundAmount > 0 && reservation.stripePaymentIntentId) {
    try {
      const refund = await paymentService.refundPayment(reservation.stripePaymentIntentId, refundAmount * 100);
      console.log('Refund completed:', refund.id);
    } catch (err) {
      console.error('Refund failed:', err.message);
    }
  }
  reservation.status = 'cancelled';
  await reservation.save();
  if (reservation.space) {
    await spaceService.updateSpaceStatus(reservation.space, 'available');
  }
  return reservation;
}

async function checkInReservation(reservationId) {
  const reservation = await Reservation.findById(reservationId).populate('space');
  if (!reservation) throw new Error('Reservation not found');
  if (reservation.status !== 'confirmed') throw new Error('Reservation is not confirmed');
  const now = new Date();
  const graceStart = new Date(reservation.startTime.getTime() - 15 * 60 * 1000);
  const graceEnd = new Date(reservation.startTime.getTime() + 15 * 60 * 1000);
  if (now < graceStart || now > graceEnd) throw new Error('Outside check-in grace period (15 min before/after start)');
  if (!reservation.space) throw new Error('No space assigned to this reservation');
  const sessionService = require('./sessionService');
  const session = await sessionService.createSession(reservation.space._id, reservation.vehiclePlate);
  return session;
}

async function markNoShow(reservationId) {
  const reservation = await Reservation.findById(reservationId);
  if (!reservation) throw new Error('Reservation not found');
  const graceEnd = new Date(reservation.endTime.getTime() + 15 * 60 * 1000);
  if (new Date() <= graceEnd) throw new Error('Cannot mark no-show until 15 minutes after endTime');
  if (reservation.status !== 'confirmed') throw new Error('Reservation is not confirmed');
  reservation.status = 'no_show';
  await reservation.save();
  if (reservation.space) {
    await spaceService.updateSpaceStatus(reservation.space, 'available');
  }
  return reservation;
}

async function getUserReservations(vehiclePlate, status = null) {
  const plates = Array.isArray(vehiclePlate) ? vehiclePlate : [vehiclePlate];
  const normalized = plates.map((p) => (p || '').toUpperCase().trim()).filter(Boolean);
  const query = normalized.length <= 1 ? { vehiclePlate: normalized[0] || '' } : { vehiclePlate: { $in: normalized } };
  if (status) query.status = status;
  return Reservation.find(query).populate('facility space').sort({ startTime: -1 });
}

async function getUpcomingReservations(facilityId = null) {
  const query = { status: 'confirmed', startTime: { $gte: new Date() } };
  if (facilityId) query.facility = facilityId;
  return Reservation.find(query).populate('facility space');
}

async function getAllReservations(filters = {}) {
  const query = {};
  if (filters.vehiclePlate) {
    const plate = (filters.vehiclePlate || '').toUpperCase().trim();
    query.vehiclePlate = plate;
  }
  if (filters.status) query.status = filters.status;
  if (filters.facilityId) query.facility = filters.facilityId;
  return Reservation.find(query).populate('facility space').sort({ startTime: -1 }).limit(200).lean();
}

module.exports = {
  createReservation,
  confirmReservation,
  cancelReservation,
  checkInReservation,
  markNoShow,
  getUserReservations,
  getUpcomingReservations,
  getAllReservations,
};
