const mongoose = require('mongoose');

// Use for ML training data - export to CSV or feed to prediction model
const occupancyLogSchema = new mongoose.Schema(
  {
    space: { type: mongoose.Schema.Types.ObjectId, ref: 'Space', required: true },
    facility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility', required: true },
    status: {
      type: String,
      required: true,
      enum: ['available', 'occupied', 'reserved', 'out_of_service'],
    },
    timestamp: { type: Date, default: Date.now, required: true },
    metadata: { type: Object },
  },
  { versionKey: false }
);

occupancyLogSchema.index({ facility: 1, timestamp: -1 });
occupancyLogSchema.index({ space: 1, timestamp: -1 });
occupancyLogSchema.index({ timestamp: -1 });

occupancyLogSchema.statics.logStatusChange = function (spaceId, facilityId, status, metadata = {}) {
  return this.create({ space: spaceId, facility: facilityId, status, metadata });
};

occupancyLogSchema.statics.getOccupancyRate = async function (facilityId, startDate, endDate) {
  const logs = await this.find({
    facility: facilityId,
    timestamp: { $gte: startDate, $lte: endDate },
  })
    .sort({ timestamp: 1 })
    .lean();
  if (logs.length === 0) return 0;
  let occupiedMs = 0;
  let lastTs = startDate.getTime();
  let lastStatus = 'available';
  for (const log of logs) {
    const ts = new Date(log.timestamp).getTime();
    if (lastStatus === 'occupied') occupiedMs += ts - lastTs;
    lastTs = ts;
    lastStatus = log.status;
  }
  if (lastStatus === 'occupied') occupiedMs += endDate.getTime() - lastTs;
  const totalMs = endDate.getTime() - startDate.getTime();
  return totalMs > 0 ? occupiedMs / totalMs : 0;
};

occupancyLogSchema.statics.getHourlyPattern = function (facilityId, dayOfWeek) {
  return this.aggregate([
    { $match: { facility: facilityId } },
    { $addFields: { dayOfWeek: { $dayOfWeek: '$timestamp' }, hour: { $hour: '$timestamp' } } },
    { $match: { dayOfWeek: dayOfWeek === undefined ? { $exists: true } : dayOfWeek } },
    { $group: { _id: '$hour', occupiedCount: { $sum: { $cond: [{ $eq: ['$status', 'occupied'] }, 1, 0] } }, total: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
};

occupancyLogSchema.statics.exportForML = async function (facilityId, startDate, endDate) {
  const logs = await this.find({
    facility: facilityId,
    timestamp: { $gte: startDate, $lte: endDate },
  })
    .sort({ timestamp: 1 })
    .lean();
  const Facility = mongoose.model('Facility');
  const facility = await Facility.findById(facilityId).lean();
  const totalCapacity = (facility && facility.totalCapacity) || 1;
  const byTime = {};
  logs.forEach((log) => {
    const d = new Date(log.timestamp);
    const key = `${d.toISOString().slice(0, 13)}`;
    if (!byTime[key]) byTime[key] = { occupied: 0, total: 0 };
    byTime[key].total++;
    if (log.status === 'occupied') byTime[key].occupied++;
  });
  return Object.entries(byTime).map(([ts, v]) => {
    const d = new Date(ts);
    return {
      timestamp: ts,
      hour: d.getUTCHours(),
      dayOfWeek: d.getDay(),
      status: v.occupied > 0 ? 'occupied' : 'available',
      occupiedCount: v.occupied,
    };
  });
};

module.exports = mongoose.model('OccupancyLog', occupancyLogSchema);
