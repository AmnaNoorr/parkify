const OccupancyLog = require('../models/OccupancyLog');
const Session = require('../models/Session');
const Space = require('../models/Space');
const Facility = require('../models/Facility');
const Violation = require('../models/Violation');
const mongoose = require('mongoose');

async function getOccupancyAnalytics(facilityId, startDate, endDate, tenantId = null) {
  const facility = await Facility.findById(facilityId).lean();
  if (!facility) return null;
  if (tenantId != null && facility.tenant && facility.tenant.toString() !== tenantId) return null;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const occupancyRate = await OccupancyLog.getOccupancyRate(facilityId, start, end);
  const hourlyPattern = [];
  for (let d = 0; d <= 6; d++) {
    const pattern = await OccupancyLog.getHourlyPattern(facilityId, d + 1);
    hourlyPattern.push({ dayOfWeek: d, hours: pattern });
  }
  const allHours = hourlyPattern.flatMap((p) => p.hours.map((h) => ({ ...h, dayOfWeek: p.dayOfWeek })));
  const byHour = {};
  allHours.forEach((h) => {
    const key = h._id;
    if (!byHour[key]) byHour[key] = { total: 0, occupied: 0 };
    byHour[key].total += h.total || 0;
    byHour[key].occupied += h.occupiedCount || 0;
  });
  const peakHours = Object.entries(byHour)
    .map(([hour, v]) => ({ hour: Number(hour), rate: v.total > 0 ? v.occupied / v.total : 0 }))
    .filter((x) => x.rate > 0)
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 5);
  return { occupancyRate, hourlyPattern, peakHours };
}

async function getRevenueAnalytics(filters = {}) {
  const match = {};
  if (filters.tenantId) {
    const facilityIds = await Facility.find({ tenant: filters.tenantId }).distinct('_id');
    match['sp.facility'] = { $in: facilityIds };
  } else if (filters.facilityId) {
    const facilityObjId = mongoose.Types.ObjectId.isValid(filters.facilityId) ? new mongoose.Types.ObjectId(filters.facilityId) : filters.facilityId;
    match['sp.facility'] = facilityObjId;
  }
  if (filters.startDate || filters.endDate) {
    match.checkOutAt = { $ne: null };
    if (filters.startDate) match.checkOutAt.$gte = new Date(filters.startDate);
    if (filters.endDate) match.checkOutAt.$lte = new Date(filters.endDate);
  } else {
    match.checkOutAt = { $ne: null };
  }
  const pipeline = [
    { $lookup: { from: 'spaces', localField: 'space', foreignField: '_id', as: 'sp' } },
    { $unwind: '$sp' },
    { $match: match },
    { $group: { _id: { facility: '$sp.facility', date: { $dateToString: { format: '%Y-%m-%d', date: '$checkOutAt' } } }, total: { $sum: '$amountPaid' } } },
  ];
  const byDayFacility = await Session.aggregate(pipeline);
  const revenueByDay = {};
  const revenueByFacility = {};
  let totalRevenue = 0;
  byDayFacility.forEach((r) => {
    totalRevenue += r.total;
    if (r._id.date) {
      revenueByDay[r._id.date] = (revenueByDay[r._id.date] || 0) + r.total;
    }
    if (r._id.facility) {
      const fid = r._id.facility.toString();
      revenueByFacility[fid] = (revenueByFacility[fid] || 0) + r.total;
    }
  });
  return { totalRevenue, revenueByDay, revenueByFacility };
}

async function getFacilityPerformance(facilityId, period = '30d', tenantId = null) {
  const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  const start = new Date();
  start.setDate(start.getDate() - days);
  const end = new Date();
  const facility = await Facility.findById(facilityId).lean();
  if (!facility) return null;
  if (tenantId != null && facility.tenant && facility.tenant.toString() !== tenantId) return null;
  const spaces = await Space.find({ facility: facilityId }).lean();
  const totalSpaces = spaces.length || 1;
  const sessions = await Session.find({
    checkOutAt: { $gte: start, $lte: end },
  })
    .populate({ path: 'space', match: { facility: facilityId } })
    .lean();
  const facilitySessions = sessions.filter((s) => s.space && s.space.facility && s.space.facility.toString() === facilityId.toString());
  const totalRevenue = facilitySessions.reduce((sum, s) => sum + (s.amountPaid || 0), 0);
  const totalDuration = facilitySessions.reduce((sum, s) => {
    const dur = s.checkOutAt && s.checkInAt ? (new Date(s.checkOutAt) - new Date(s.checkInAt)) / (1000 * 60) : 0;
    return sum + dur;
  }, 0);
  const avgDuration = facilitySessions.length > 0 ? totalDuration / facilitySessions.length : 0;
  const turnoverRate = facilitySessions.length / (totalSpaces * days) || 0;
  const occupancyRate = await OccupancyLog.getOccupancyRate(facilityId, start, end);
  return {
    totalSpaces,
    sessionsCount: facilitySessions.length,
    totalRevenue,
    revenuePerSpace: totalSpaces > 0 ? totalRevenue / totalSpaces : 0,
    avgSessionDurationMinutes: Math.round(avgDuration),
    turnoverRatePerDay: Math.round(turnoverRate * 100) / 100,
    occupancyRate,
  };
}

async function getCityWideDashboard(tenantId = null) {
  const facilityQuery = tenantId ? { tenant: tenantId } : {};
  const facilities = await Facility.find(facilityQuery).lean();
  const facilityIds = facilities.map((f) => f._id);
  const totalSpaces = facilities.reduce((sum, f) => sum + (f.totalCapacity || 0), 0);
  const spaces = await Space.find(tenantId ? { facility: { $in: facilityIds } } : {}).lean();
  const occupied = spaces.filter((s) => s.currentStatus === 'occupied').length;
  const sessionMatch = { checkOutAt: { $ne: null } };
  if (tenantId) {
    const spaceIds = await Space.find({ facility: { $in: facilityIds } }).distinct('_id');
    sessionMatch.space = { $in: spaceIds };
  }
  const revenueResult = await Session.aggregate([
    { $match: sessionMatch },
    { $group: { _id: null, total: { $sum: '$amountPaid' } } },
  ]);
  const totalRevenue = revenueResult[0]?.total ?? 0;
  const violationMatch = tenantId ? { facility: { $in: facilityIds } } : {};
  const violations = await Violation.countDocuments(violationMatch);
  const byFacility = await Session.aggregate([
    { $match: sessionMatch },
    { $lookup: { from: 'spaces', localField: 'space', foreignField: '_id', as: 'sp' } },
    { $unwind: '$sp' },
    ...(tenantId ? [{ $match: { 'sp.facility': { $in: facilityIds } } }] : []),
    { $group: { _id: '$sp.facility', revenue: { $sum: '$amountPaid' } } },
    { $sort: { revenue: -1 } },
    { $limit: 10 },
  ]);
  const topFacilities = await Facility.find({ _id: { $in: byFacility.map((b) => b._id) } }).lean();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const violationHotspots = tenantId
    ? await Violation.aggregate([
        { $match: { reportedAt: { $gte: since, $lte: new Date() }, facility: { $in: facilityIds } } },
        { $group: { _id: '$facility', count: { $sum: 1 }, totalFines: { $sum: '$fineAmount' } } },
        { $lookup: { from: 'facilities', localField: '_id', foreignField: '_id', as: 'facilityDoc' } },
        { $unwind: { path: '$facilityDoc', preserveNullAndEmptyArrays: true } },
        { $project: { facility: '$_id', count: 1, totalFines: 1, facilityName: '$facilityDoc.name' } },
      ])
    : await Violation.getHotspots(since, new Date());
  return {
    totalSpaces,
    occupied,
    available: totalSpaces - occupied,
    totalRevenue,
    totalViolations: violations,
    topPerformingFacilities: byFacility.map((b) => ({
      facility: topFacilities.find((f) => f._id.toString() === b._id.toString()),
      revenue: b.revenue,
    })),
    mostViolatedZones: violationHotspots,
  };
}

module.exports = {
  getOccupancyAnalytics,
  getRevenueAnalytics,
  getFacilityPerformance,
  getCityWideDashboard,
};
