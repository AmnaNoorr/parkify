const OccupancyLog = require('../models/OccupancyLog');
const Facility = require('../models/Facility');

async function predictDemand(facilityId, targetDatetime) {
  const target = new Date(targetDatetime);
  const dayOfWeek = target.getDay();
  const hour = target.getHours();
  const fourWeeksAgo = new Date(target);
  fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);
  const logs = await OccupancyLog.find({
    facility: facilityId,
    timestamp: { $gte: fourWeeksAgo, $lte: target },
  })
    .lean();
  const sameSlot = logs.filter((l) => {
    const d = new Date(l.timestamp);
    return d.getDay() === dayOfWeek && d.getHours() === hour;
  });
  const occupied = sameSlot.filter((l) => l.status === 'occupied').length;
  let rate = sameSlot.length > 0 ? occupied / sameSlot.length : 0.5;
  if (dayOfWeek === 0 || dayOfWeek === 6) rate = Math.min(1, rate * 1.2);
  return Math.round(rate * 100);
}

async function getDemandMultiplier(facilityId, datetime) {
  const pct = await predictDemand(facilityId, datetime || new Date());
  if (pct >= 80) return 1.5;
  if (pct >= 60) return 1.2;
  if (pct >= 40) return 1.0;
  return 0.8;
}

async function predictAvailability(facilityId, datetime) {
  const facility = await Facility.findById(facilityId).lean();
  const capacity = facility?.totalCapacity || 0;
  const occupancyPct = await predictDemand(facilityId, datetime || new Date());
  const available = Math.max(0, Math.round(capacity * (1 - occupancyPct / 100)));
  return available;
}

async function getWeeklyForecast(facilityId) {
  const result = [];
  const now = new Date();
  for (let d = 0; d < 7; d++) {
    const date = new Date(now);
    date.setDate(date.getDate() + d);
    for (let h = 0; h < 24; h++) {
      date.setHours(h, 0, 0, 0);
      const pct = await predictDemand(facilityId, date);
      let demandLevel = 'medium';
      if (pct >= 70) demandLevel = 'high';
      else if (pct < 40) demandLevel = 'low';
      result.push({
        datetime: date.toISOString(),
        predictedOccupancy: pct,
        demandLevel,
      });
    }
  }
  return result;
}

module.exports = {
  predictDemand,
  getDemandMultiplier,
  predictAvailability,
  getWeeklyForecast,
};
