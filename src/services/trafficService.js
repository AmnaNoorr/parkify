/**
 * Traffic Flow & Congestion Prediction Service
 * ───────────────────────────────────────────────
 * Predicts traffic congestion caused by parking search ("cruising").
 * Correlates parking unavailability with traffic jams.
 * Suggests alternative routes & parking on less-congested approaches.
 */

const Facility = require('../models/Facility');
const Space = require('../models/Space');
const OccupancyLog = require('../models/OccupancyLog');

/* ────────── CITY ROAD SEGMENTS ────────── */

const ROAD_SEGMENTS = [
  { id: 'r1',  name: 'Main Street',            from: [73.030, 33.698], to: [73.040, 33.700], baseCongestion: 0.35, parkingDensity: 'high' },
  { id: 'r2',  name: 'Station Road',           from: [73.040, 33.692], to: [73.050, 33.694], baseCongestion: 0.45, parkingDensity: 'high' },
  { id: 'r3',  name: 'University Avenue',      from: [73.055, 33.710], to: [73.070, 33.712], baseCongestion: 0.25, parkingDensity: 'medium' },
  { id: 'r4',  name: 'Market Lane',            from: [73.050, 33.706], to: [73.058, 33.708], baseCongestion: 0.55, parkingDensity: 'high' },
  { id: 'r5',  name: 'Lake Road',              from: [73.020, 33.685], to: [73.030, 33.688], baseCongestion: 0.15, parkingDensity: 'low' },
  { id: 'r6',  name: 'Hospital Road',          from: [73.035, 33.695], to: [73.042, 33.697], baseCongestion: 0.40, parkingDensity: 'medium' },
  { id: 'r7',  name: 'Tech Park Connector',    from: [73.045, 33.697], to: [73.055, 33.699], baseCongestion: 0.30, parkingDensity: 'medium' },
  { id: 'r8',  name: 'Airport Express',        from: [73.060, 33.650], to: [73.095, 33.618], baseCongestion: 0.20, parkingDensity: 'low' },
  { id: 'r9',  name: 'Ring Road North',        from: [73.025, 33.715], to: [73.060, 33.718], baseCongestion: 0.28, parkingDensity: 'low' },
  { id: 'r10', name: 'Old City Bypass',        from: [73.038, 33.714], to: [73.048, 33.716], baseCongestion: 0.50, parkingDensity: 'high' },
  { id: 'r11', name: 'Green Belt Drive',       from: [73.028, 33.702], to: [73.036, 33.705], baseCongestion: 0.12, parkingDensity: 'low' },
  { id: 'r12', name: 'Commercial District Ave',from: [73.032, 33.699], to: [73.040, 33.701], baseCongestion: 0.48, parkingDensity: 'high' },
];

/* ────────── PARKING ZONE → ROAD MAPPING ────────── */

const PARKING_ROAD_MAP = {
  'City Center Garage':   ['r1', 'r12'],
  'Mall Parking Lot':     ['r1', 'r2'],
  'Station Parking':      ['r2'],
  'Green Park Basement':  ['r1', 'r11'],
  'Tech Hub Garage':      ['r7'],
  'Airport Parking':      ['r8'],
  'Market Street Lot':    ['r4', 'r10'],
  'Riverside Parking':    ['r5'],
  'University Parking':   ['r3'],
  'Hospital Parking':     ['r6'],
  'Convention Center':    ['r1', 'r12'],
  'Old City Lot':         ['r4', 'r10'],
  'Lake View Parking':    ['r5'],
  'Business District P1': ['r1', 'r12'],
  'Sports Complex Lot':   ['r7', 'r3'],
};

/* ────────── HISTORICAL CRUISING PATTERNS ────────── */

function generateCruisingData() {
  const data = [];
  const now = new Date();
  for (let d = 29; d >= 0; d--) {
    for (let h = 0; h < 24; h++) {
      const dt = new Date(now);
      dt.setDate(dt.getDate() - d);
      dt.setHours(h, 0, 0, 0);
      const dow = dt.getDay();
      const isWeekend = dow === 0 || dow === 6;

      ROAD_SEGMENTS.forEach((seg) => {
        let cruisingPct = seg.baseCongestion;
        // Time patterns
        if (h >= 8 && h <= 10) cruisingPct *= 1.8;
        else if (h >= 12 && h <= 14) cruisingPct *= 1.4;
        else if (h >= 17 && h <= 19) cruisingPct *= 2.0;
        else if (h >= 21 || h <= 6) cruisingPct *= 0.3;

        if (isWeekend) cruisingPct *= 0.65;

        // Parking density impact
        if (seg.parkingDensity === 'high') cruisingPct *= 1.3;
        else if (seg.parkingDensity === 'low') cruisingPct *= 0.7;

        const noise = (Math.random() - 0.5) * 0.15;
        cruisingPct = Math.max(0, Math.min(1, cruisingPct + noise));

        data.push({
          roadId: seg.id,
          timestamp: dt.toISOString(),
          hour: h,
          dayOfWeek: dow,
          cruisingRatio: Math.round(cruisingPct * 100) / 100,
          congestionLevel: cruisingPct >= 0.7 ? 'severe' : cruisingPct >= 0.5 ? 'high' : cruisingPct >= 0.3 ? 'moderate' : 'low',
        });
      });
    }
  }
  return data;
}

/* ────────── PREDICT CONGESTION ────────── */

function predictCongestion(hours = 24) {
  const historicalData = generateCruisingData();
  const now = new Date();
  const predictions = [];

  for (let h = 1; h <= hours; h++) {
    const target = new Date(now);
    target.setHours(target.getHours() + h, 0, 0, 0);
    const targetHour = target.getHours();
    const targetDow = target.getDay();

    const hourData = {};
    ROAD_SEGMENTS.forEach((seg) => {
      const relevant = historicalData.filter(
        (r) => r.roadId === seg.id && r.hour === targetHour && r.dayOfWeek === targetDow
      );
      if (relevant.length === 0) {
        hourData[seg.id] = seg.baseCongestion;
        return;
      }
      // Weighted moving average (recent data weighs more)
      const weights = relevant.map((_, i) => Math.pow(0.9, relevant.length - 1 - i));
      const totalW = weights.reduce((a, b) => a + b, 0);
      const avg = relevant.reduce((s, r, i) => s + r.cruisingRatio * weights[i], 0) / totalW;
      hourData[seg.id] = Math.round(avg * 100) / 100;
    });

    predictions.push({
      datetime: target.toISOString(),
      hour: targetHour,
      segments: ROAD_SEGMENTS.map((seg) => {
        const congestion = hourData[seg.id] || seg.baseCongestion;
        return {
          id: seg.id,
          name: seg.name,
          congestion: Math.round(congestion * 100),
          level: congestion >= 0.7 ? 'severe' : congestion >= 0.5 ? 'high' : congestion >= 0.3 ? 'moderate' : 'low',
          cruisingTraffic: Math.round(congestion * 40), // estimated vehicles cruising
          coordinates: { from: seg.from, to: seg.to },
          parkingDensity: seg.parkingDensity,
        };
      }),
    });
  }

  return predictions;
}

/* ────────── CORRELATION: PARKING UNAVAILABILITY ↔ TRAFFIC ────────── */

function computeCorrelations() {
  const historical = generateCruisingData();
  const correlations = [];

  ROAD_SEGMENTS.forEach((seg) => {
    const segData = historical.filter((r) => r.roadId === seg.id);
    // Group by hour
    const byHour = {};
    segData.forEach((r) => {
      if (!byHour[r.hour]) byHour[r.hour] = [];
      byHour[r.hour].push(r.cruisingRatio);
    });

    // Find peak cruising hours
    const hourAvgs = Object.entries(byHour).map(([hour, vals]) => ({
      hour: Number(hour),
      avgCruising: vals.reduce((a, b) => a + b, 0) / vals.length,
    }));
    hourAvgs.sort((a, b) => b.avgCruising - a.avgCruising);

    correlations.push({
      roadId: seg.id,
      roadName: seg.name,
      parkingDensity: seg.parkingDensity,
      peakCruisingHours: hourAvgs.slice(0, 3).map((h) => ({ hour: h.hour, avgCongestion: Math.round(h.avgCruising * 100) })),
      avgDailyCongestion: Math.round((hourAvgs.reduce((s, h) => s + h.avgCruising, 0) / hourAvgs.length) * 100),
      correlationStrength: seg.parkingDensity === 'high' ? 'strong' : seg.parkingDensity === 'medium' ? 'moderate' : 'weak',
    });
  });

  correlations.sort((a, b) => b.avgDailyCongestion - a.avgDailyCongestion);
  return correlations;
}

/* ────────── ALTERNATIVE ROUTES ────────── */

function suggestAlternativeRoutes(destinationArea) {
  const predictions = predictCongestion(1);
  const current = predictions[0];
  if (!current) return [];

  const congested = current.segments.filter((s) => s.level === 'high' || s.level === 'severe');
  const clear = current.segments.filter((s) => s.level === 'low' || s.level === 'moderate');

  const alternatives = congested.map((blocked) => {
    // Find nearby clear routes
    const nearby = clear.filter((c) => {
      const dist = Math.abs(c.coordinates.from[0] - blocked.coordinates.from[0]) +
                   Math.abs(c.coordinates.from[1] - blocked.coordinates.from[1]);
      return dist < 0.03;
    });

    // Find parking on alternative routes
    const altParking = [];
    Object.entries(PARKING_ROAD_MAP).forEach(([parkName, roads]) => {
      const onAlt = nearby.some((nr) => roads.includes(nr.id));
      const notOnBlocked = !roads.includes(blocked.id);
      if (onAlt && notOnBlocked) {
        altParking.push(parkName);
      }
    });

    return {
      avoidRoute: { id: blocked.id, name: blocked.name, congestion: blocked.congestion, level: blocked.level },
      alternativeRoutes: nearby.map((n) => ({
        id: n.id,
        name: n.name,
        congestion: n.congestion,
        level: n.level,
        timeSaved: Math.round((blocked.congestion - n.congestion) / 10) + ' min',
      })),
      alternateParking: altParking,
    };
  });

  return alternatives.filter((a) => a.alternativeRoutes.length > 0);
}

/* ────────── DRIVER ALERTS ────────── */

function getDriverAlerts(targetHour = null) {
  const h = targetHour != null ? targetHour : new Date().getHours();
  const predictions = predictCongestion(2);
  const next = predictions[0];
  if (!next) return [];

  const alerts = [];
  const severe = next.segments.filter((s) => s.level === 'severe');
  const high = next.segments.filter((s) => s.level === 'high');

  if (severe.length > 0) {
    alerts.push({
      severity: 'critical',
      message: `Severe congestion on ${severe.map((s) => s.name).join(', ')}. Consider alternative parking.`,
      routes: severe.map((s) => s.name),
    });
  }
  if (high.length > 0) {
    alerts.push({
      severity: 'warning',
      message: `High traffic on ${high.map((s) => s.name).join(', ')}. Recommend parking on less-congested routes.`,
      routes: high.map((s) => s.name),
    });
  }

  // Suggest parking on clear routes
  const clearRouteIds = next.segments.filter((s) => s.level === 'low').map((s) => s.id);
  const suggestedParking = [];
  Object.entries(PARKING_ROAD_MAP).forEach(([name, roads]) => {
    if (roads.some((r) => clearRouteIds.includes(r))) {
      suggestedParking.push(name);
    }
  });
  if (suggestedParking.length > 0) {
    alerts.push({
      severity: 'info',
      message: `Less congested parking access: ${suggestedParking.slice(0, 4).join(', ')}`,
      parking: suggestedParking.slice(0, 4),
    });
  }

  return alerts;
}

/* ────────── FULL REPORT ────────── */

async function getTrafficReport(hours = 24) {
  const predictions = predictCongestion(hours);
  const correlations = computeCorrelations();
  const alternatives = suggestAlternativeRoutes();
  const alerts = getDriverAlerts();

  // Summary stats
  const allSegments = predictions.flatMap((p) => p.segments);
  const avgCongestion = Math.round(allSegments.reduce((s, seg) => s + seg.congestion, 0) / allSegments.length);
  const hotspots = correlations.filter((c) => c.correlationStrength === 'strong');
  const severeHours = predictions.filter((p) => p.segments.some((s) => s.level === 'severe')).length;

  return {
    generatedAt: new Date().toISOString(),
    predictionHorizon: `${hours}h`,
    summary: {
      avgCongestion,
      totalRoadSegments: ROAD_SEGMENTS.length,
      hotspotCount: hotspots.length,
      severeHoursAhead: severeHours,
      estimatedCruisingVehicles: Math.round(avgCongestion * 0.4 * ROAD_SEGMENTS.length),
    },
    predictions,
    correlations,
    alternatives,
    alerts,
    roadSegments: ROAD_SEGMENTS,
  };
}

module.exports = {
  predictCongestion,
  computeCorrelations,
  suggestAlternativeRoutes,
  getDriverAlerts,
  getTrafficReport,
  ROAD_SEGMENTS,
  PARKING_ROAD_MAP,
};
