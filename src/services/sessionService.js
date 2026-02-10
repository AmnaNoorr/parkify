const Space = require('../models/Space');
const Session = require('../models/Session');
const Facility = require('../models/Facility');
const OccupancyLog = require('../models/OccupancyLog');
const spaceService = require('./spaceService');

async function createSession(spaceId, vehiclePlate) {
  const space = await Space.findById(spaceId).populate('facility');
  if (!space) throw new Error('Space not found');
  if (space.currentStatus !== 'available') throw new Error('Space is not available');
  const active = await Session.getActiveSession(spaceId);
  if (active) throw new Error('Space already has an active session');

  const session = await Session.create({
    space: spaceId,
    vehiclePlate: (vehiclePlate || '').toUpperCase().trim(),
    checkInAt: new Date(),
    paymentStatus: 'pending',
  });
  await spaceService.updateSpaceStatus(spaceId, 'occupied');
  await OccupancyLog.logStatusChange(spaceId, space.facility._id, 'occupied', {});
  return Session.findById(session._id).populate('space');
}

async function getActiveSession(spaceId) {
  return Session.getActiveSession(spaceId);
}

async function checkOutSession(sessionId, paymentData) {
  const session = await Session.findById(sessionId).populate('space');
  if (!session) throw new Error('Session not found');
  if (session.checkOutAt) throw new Error('Session already checked out');

  const facility = await Facility.findById(session.space.facility);
  const pricePerHour = facility ? facility.basePricePerHour : 0;
  const amount = session.calculateAmount(pricePerHour);
  const amountPaid = paymentData?.amountPaid ?? amount;

  session.checkOutAt = new Date();
  session.amountPaid = amountPaid;
  session.paymentStatus = 'paid';
  if (paymentData?.stripePaymentIntentId) session.stripePaymentIntentId = paymentData.stripePaymentIntentId;
  await session.save();

  await spaceService.updateSpaceStatus(session.space._id, 'available');
  await OccupancyLog.logStatusChange(session.space._id, session.space.facility, 'available', {});

  return Session.findById(sessionId).populate('space').then((s) => ({ ...s.toObject(), amount: amountPaid }));
}

async function getUserSessions(vehiclePlate, limit = 10) {
  const plates = Array.isArray(vehiclePlate) ? vehiclePlate : [vehiclePlate];
  const normalized = plates.map((p) => (p || '').toUpperCase().trim()).filter(Boolean);
  const query = normalized.length <= 1 ? { vehiclePlate: normalized[0] || '' } : { vehiclePlate: { $in: normalized } };
  return Session.find(query)
    .populate({ path: 'space', populate: { path: 'facility' } })
    .sort({ checkInAt: -1 })
    .limit(limit)
    .lean();
}

async function detectOverstays() {
  const activeSessions = await Session.find({ checkOutAt: null }).populate('space');
  const now = new Date();
  const overstays = [];
  for (const session of activeSessions) {
    const facility = await Facility.findById(session.space?.facility);
    const maxHours = 24;
    const expectedEnd = new Date(session.checkInAt.getTime() + maxHours * 60 * 60 * 1000);
    if (now > expectedEnd) {
      overstays.push({
        session,
        overdueMinutes: Math.floor((now - expectedEnd) / (60 * 1000)),
      });
    }
  }
  return overstays;
}

async function extendSession(sessionId, additionalMinutes, additionalPayment) {
  const session = await Session.findById(sessionId);
  if (!session) throw new Error('Session not found');
  if (session.checkOutAt) throw new Error('Session already checked out');
  session.amountPaid = (session.amountPaid || 0) + (additionalPayment || 0);
  await session.save();
  return session;
}

async function getAllSessions(filters = {}, limit = 50) {
  const query = {};
  if (filters.vehiclePlate) {
    const plate = (filters.vehiclePlate || '').toUpperCase().trim();
    query.vehiclePlate = plate;
  }
  if (filters.active === true) query.checkOutAt = null;
  if (filters.active === false) query.checkOutAt = { $ne: null };
  return Session.find(query)
    .populate({ path: 'space', populate: { path: 'facility' } })
    .sort({ checkInAt: -1 })
    .limit(limit)
    .lean();
}

module.exports = {
  createSession,
  getActiveSession,
  checkOutSession,
  getUserSessions,
  detectOverstays,
  extendSession,
  getAllSessions,
};
