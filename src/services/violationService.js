const Violation = require('../models/Violation');
const Facility = require('../models/Facility');

async function reportViolation(violationData) {
  const {
    type,
    vehiclePlate,
    facilityId,
    spaceId,
    location,
    photoUrl,
    reportedBy,
    fineAmount,
    notes,
  } = violationData;
  if (!type || !vehiclePlate || fineAmount == null) throw new Error('type, vehiclePlate, and fineAmount are required');
  const violation = await Violation.create({
    type,
    vehiclePlate: (vehiclePlate || '').toUpperCase().trim(),
    facility: facilityId || undefined,
    space: spaceId || undefined,
    location: location || undefined,
    photoUrl: photoUrl || undefined,
    reportedBy: reportedBy || undefined,
    fineAmount: Number(fineAmount),
    notes: notes || undefined,
    status: 'pending',
  });
  return violation;
}

async function getViolationById(id) {
  const violation = await Violation.findById(id).populate('facility space');
  return violation || null;
}

async function getAllViolations(filters = {}, page = 1, limit = 20) {
  const query = {};
  if (filters.tenantId) {
    const facilityIds = await Facility.find({ tenant: filters.tenantId }).distinct('_id');
    query.facility = { $in: facilityIds };
  }
  if (filters.status) query.status = filters.status;
  if (filters.type) query.type = filters.type;
  if (filters.facilityId) query.facility = filters.facilityId;
  if (filters.vehiclePlate) query.vehiclePlate = (filters.vehiclePlate || '').toUpperCase().trim();
  // Filter by driver's vehicle plates array
  if (filters.vehiclePlates && filters.vehiclePlates.length) {
    query.vehiclePlate = { $in: filters.vehiclePlates };
  }
  if (filters.dateRange && (filters.dateRange.start || filters.dateRange.end)) {
    query.reportedAt = {};
    if (filters.dateRange.start) query.reportedAt.$gte = new Date(filters.dateRange.start);
    if (filters.dateRange.end) query.reportedAt.$lte = new Date(filters.dateRange.end);
  }

  const total = await Violation.countDocuments(query);
  const violations = await Violation.find(query)
    .populate('facility space')
    .sort({ reportedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return {
    violations,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  };
}

async function updateViolationStatus(violationId, newStatus, notes = '') {
  const violation = await Violation.updateStatus(violationId, newStatus, notes);
  return violation;
}

async function processPayment(violationId, paymentIntentId) {
  const violation = await Violation.findByIdAndUpdate(
    violationId,
    { status: 'paid', stripePaymentIntentId: paymentIntentId },
    { new: true }
  );
  return violation;
}

async function fileAppeal(violationId, appealReason) {
  const violation = await Violation.findById(violationId);
  if (!violation) throw new Error('Violation not found');
  if (!['pending', 'verified'].includes(violation.status)) throw new Error('Appeal not allowed for current status');
  violation.status = 'appealed';
  violation.appealReason = appealReason;
  await violation.save();
  return violation;
}

async function getViolationStats(filters = {}) {
  const match = {};
  if (filters.tenantId) {
    const facilityIds = await Facility.find({ tenant: filters.tenantId }).distinct('_id');
    match.facility = { $in: facilityIds };
  }
  if (filters.facilityId) match.facility = filters.facilityId;
  if (filters.dateRange && (filters.dateRange.start || filters.dateRange.end)) {
    match.reportedAt = {};
    if (filters.dateRange.start) match.reportedAt.$gte = new Date(filters.dateRange.start);
    if (filters.dateRange.end) match.reportedAt.$lte = new Date(filters.dateRange.end);
  }
  const byType = await Violation.aggregate([
    ...(Object.keys(match).length ? [{ $match: match }] : []),
    { $group: { _id: '$type', count: { $sum: 1 }, totalFines: { $sum: '$fineAmount' } } },
    { $project: { type: '$_id', count: 1, totalFines: 1, _id: 0 } },
  ]);
  const totals = await Violation.aggregate([
    ...(Object.keys(match).length ? [{ $match: match }] : []),
    { $group: { _id: null, totalViolations: { $sum: 1 }, totalFinesCollected: { $sum: '$fineAmount' } } },
  ]);
  return {
    byType,
    totalViolations: totals[0]?.totalViolations ?? 0,
    totalFinesCollected: totals[0]?.totalFinesCollected ?? 0,
  };
}

async function getHotspots(startDate, endDate, tenantId = null) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (tenantId) {
    const facilityIds = await Facility.find({ tenant: tenantId }).distinct('_id');
    return Violation.aggregate([
      { $match: { reportedAt: { $gte: start, $lte: end }, facility: { $in: facilityIds } } },
      { $group: { _id: '$facility', count: { $sum: 1 }, totalFines: { $sum: '$fineAmount' } } },
      { $lookup: { from: 'facilities', localField: '_id', foreignField: '_id', as: 'facilityDoc' } },
      { $unwind: { path: '$facilityDoc', preserveNullAndEmptyArrays: true } },
      { $project: { facility: '$_id', count: 1, totalFines: 1, facilityName: '$facilityDoc.name' } },
    ]);
  }
  return Violation.getHotspots(start, end);
}

async function getRepeatOffenders(minViolations = 3, tenantId = null) {
  if (tenantId) {
    const facilityIds = await Facility.find({ tenant: tenantId }).distinct('_id');
    return Violation.aggregate([
      { $match: { facility: { $in: facilityIds } } },
      { $group: { _id: '$vehiclePlate', count: { $sum: 1 }, totalFines: { $sum: '$fineAmount' } } },
      { $match: { count: { $gte: minViolations } } },
      { $project: { vehiclePlate: '$_id', count: 1, totalFines: 1, _id: 0 } },
    ]);
  }
  return Violation.getRepeatOffenders(minViolations);
}

module.exports = {
  reportViolation,
  getViolationById,
  getAllViolations,
  updateViolationStatus,
  processPayment,
  fileAppeal,
  getViolationStats,
  getHotspots,
  getRepeatOffenders,
};
