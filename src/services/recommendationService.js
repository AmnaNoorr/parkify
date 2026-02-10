/**
 * Advanced Parking Recommendation Engine
 * ──────────────────────────────────────────
 * Multi-objective optimisation: cost, walking distance, search-time,
 * availability probability, user preference score.
 * Personalisation: price-sensitive vs convenience-focused, past behaviour.
 * Context-aware: destination type, trip purpose, time constraints.
 */

const Facility = require('../models/Facility');
const Space = require('../models/Space');
const Session = require('../models/Session');
const Reservation = require('../models/Reservation');
const predictionService = require('./predictionService');

/* ────────── HARDCODED CITY PARKING LIST (enriched) ────────── */

const CITY_PARKING = [
  { id: 'p1',  name: 'City Center Garage',    lat: 33.6995, lng: 73.0363, price: 120, distance: 0.5, availability: 85, type: 'multi_story',  amenities: ['ev_charging', 'cctv', 'covered'], avgSearchTime: 3 },
  { id: 'p2',  name: 'Mall Parking Lot',      lat: 33.7010, lng: 73.0410, price: 80,  distance: 1.2, availability: 60, type: 'surface_lot',  amenities: ['cctv'], avgSearchTime: 8 },
  { id: 'p3',  name: 'Station Parking',       lat: 33.6920, lng: 73.0480, price: 60,  distance: 2.0, availability: 40, type: 'surface_lot',  amenities: ['24hr'], avgSearchTime: 12 },
  { id: 'p4',  name: 'Green Park Basement',   lat: 33.7040, lng: 73.0330, price: 150, distance: 0.3, availability: 92, type: 'underground',  amenities: ['ev_charging', 'valet', 'covered', 'cctv'], avgSearchTime: 2 },
  { id: 'p5',  name: 'Tech Hub Garage',       lat: 33.6980, lng: 73.0510, price: 100, distance: 1.5, availability: 70, type: 'multi_story',  amenities: ['cctv', 'covered'], avgSearchTime: 5 },
  { id: 'p6',  name: 'Airport Parking',       lat: 33.6160, lng: 73.0990, price: 200, distance: 5.0, availability: 95, type: 'multi_story',  amenities: ['shuttle', 'ev_charging', '24hr', 'cctv', 'covered'], avgSearchTime: 1 },
  { id: 'p7',  name: 'Market Street Lot',     lat: 33.7080, lng: 73.0560, price: 50,  distance: 3.0, availability: 30, type: 'street',       amenities: [], avgSearchTime: 18 },
  { id: 'p8',  name: 'Riverside Parking',     lat: 33.6870, lng: 73.0290, price: 70,  distance: 2.5, availability: 55, type: 'surface_lot',  amenities: ['covered'], avgSearchTime: 10 },
  { id: 'p9',  name: 'University Parking',    lat: 33.7120, lng: 73.0680, price: 40,  distance: 4.0, availability: 20, type: 'surface_lot',  amenities: [], avgSearchTime: 22 },
  { id: 'p10', name: 'Hospital Parking',      lat: 33.6960, lng: 73.0400, price: 90,  distance: 1.8, availability: 75, type: 'underground',  amenities: ['covered', 'cctv', '24hr'], avgSearchTime: 6 },
  { id: 'p11', name: 'Convention Center',     lat: 33.7000, lng: 73.0350, price: 140, distance: 0.8, availability: 78, type: 'multi_story',  amenities: ['valet', 'ev_charging', 'covered', 'cctv'], avgSearchTime: 4 },
  { id: 'p12', name: 'Old City Lot',          lat: 33.7150, lng: 73.0420, price: 35,  distance: 3.5, availability: 25, type: 'street',       amenities: [], avgSearchTime: 20 },
  { id: 'p13', name: 'Lake View Parking',     lat: 33.6850, lng: 73.0250, price: 110, distance: 2.2, availability: 82, type: 'surface_lot',  amenities: ['cctv', 'covered'], avgSearchTime: 5 },
  { id: 'p14', name: 'Business District P1',  lat: 33.6990, lng: 73.0370, price: 130, distance: 0.6, availability: 68, type: 'underground',  amenities: ['ev_charging', 'covered', 'cctv'], avgSearchTime: 4 },
  { id: 'p15', name: 'Sports Complex Lot',    lat: 33.7060, lng: 73.0550, price: 75,  distance: 2.8, availability: 50, type: 'surface_lot',  amenities: ['24hr'], avgSearchTime: 14 },
];

/* ────────── USER PROFILE LEARNING ────────── */

const userProfiles = {}; // In-memory store (production: DB)

function getUserProfile(userId) {
  if (!userProfiles[userId]) {
    userProfiles[userId] = {
      preferenceType: 'balanced', // 'price_sensitive', 'convenience_focused', 'balanced'
      frequentFacilities: [],
      totalTrips: 0,
      avgPricePaid: 0,
      avgDistanceTraveled: 0,
      weights: { cost: 0.25, distance: 0.25, searchTime: 0.15, availability: 0.20, preference: 0.15 },
    };
  }
  return userProfiles[userId];
}

function updateUserProfile(userId, selection) {
  const profile = getUserProfile(userId);
  profile.totalTrips++;

  // Track frequent facilities
  const idx = profile.frequentFacilities.findIndex((f) => f.id === selection.id);
  if (idx >= 0) {
    profile.frequentFacilities[idx].count++;
  } else {
    profile.frequentFacilities.push({ id: selection.id, name: selection.name, count: 1 });
  }
  profile.frequentFacilities.sort((a, b) => b.count - a.count);

  // Update averages
  profile.avgPricePaid = ((profile.avgPricePaid * (profile.totalTrips - 1)) + selection.price) / profile.totalTrips;
  profile.avgDistanceTraveled = ((profile.avgDistanceTraveled * (profile.totalTrips - 1)) + selection.distance) / profile.totalTrips;

  // Infer preference type
  if (profile.avgPricePaid < 70) profile.preferenceType = 'price_sensitive';
  else if (profile.avgDistanceTraveled < 1.5) profile.preferenceType = 'convenience_focused';
  else profile.preferenceType = 'balanced';

  // Adjust weights
  if (profile.preferenceType === 'price_sensitive') {
    profile.weights = { cost: 0.35, distance: 0.20, searchTime: 0.15, availability: 0.15, preference: 0.15 };
  } else if (profile.preferenceType === 'convenience_focused') {
    profile.weights = { cost: 0.15, distance: 0.30, searchTime: 0.20, availability: 0.20, preference: 0.15 };
  }

  return profile;
}

/* ────────── CONTEXT-AWARE ADJUSTMENTS ────────── */

const DESTINATION_PROFILES = {
  shopping:   { expectedDuration: 3,  parkingType: 'multi_story',  priceWeight: 1.0, distanceWeight: 1.2 },
  office:     { expectedDuration: 9,  parkingType: 'underground',  priceWeight: 0.8, distanceWeight: 1.5 },
  restaurant: { expectedDuration: 2,  parkingType: 'any',          priceWeight: 1.0, distanceWeight: 1.3 },
  hospital:   { expectedDuration: 2,  parkingType: 'any',          priceWeight: 0.5, distanceWeight: 1.8 },
  airport:    { expectedDuration: 48, parkingType: 'multi_story',  priceWeight: 1.5, distanceWeight: 0.6 },
  event:      { expectedDuration: 4,  parkingType: 'any',          priceWeight: 0.8, distanceWeight: 1.0 },
};

const TRIP_PURPOSE_WEIGHTS = {
  business: { distance: 1.5, availability: 1.3, searchTime: 1.5 },
  leisure:  { cost: 1.5, distance: 0.8, availability: 0.9 },
  errand:   { distance: 1.2, searchTime: 1.3 },
  commute:  { cost: 1.3, availability: 1.1 },
};

/* ────────── NORMALISE HELPER ────────── */

function minMaxNorm(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max === min) return values.map(() => 0.5);
  return values.map((v) => (v - min) / (max - min));
}

/* ────────── MAIN RECOMMENDATION ────────── */

async function getRecommendations({
  userId,
  location,                            // { lat, lng }
  destination = null,                  // 'shopping' | 'office' | etc
  tripPurpose = null,                  // 'business' | 'leisure' etc
  timeConstraint = null,               // 'urgent' | 'flexible' | null
  maxResults = 10,
} = {}) {
  const profile = getUserProfile(userId || 'anonymous');
  const weights = { ...profile.weights };

  // Contextual adjustments
  const destProfile = DESTINATION_PROFILES[destination] || {};
  const tripWeights = TRIP_PURPOSE_WEIGHTS[tripPurpose] || {};
  Object.keys(tripWeights).forEach((k) => {
    if (weights[k] != null) weights[k] *= tripWeights[k];
  });

  if (timeConstraint === 'urgent') {
    weights.availability *= 1.8;
    weights.searchTime *= 1.5;
    weights.cost *= 0.6;
  }

  // Normalise weights
  const totalW = Object.values(weights).reduce((a, b) => a + b, 0);
  Object.keys(weights).forEach((k) => { weights[k] /= totalW; });

  // Get parking options (could integrate DB facilities here)
  let options = [...CITY_PARKING];

  // If we have DB facilities, merge them
  try {
    if (location && location.lat && location.lng) {
      const dbFacilities = await Facility.find({
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [location.lng, location.lat] },
            $maxDistance: 10000,
          },
        },
      }).lean();
      for (const f of dbFacilities) {
        const spaces = await Space.countDocuments({ facility: f._id, currentStatus: 'available' });
        const total = f.totalCapacity || 1;
        const avail = Math.round((spaces / total) * 100);
        const dist = haversine(location.lat, location.lng, f.location.coordinates[1], f.location.coordinates[0]);
        options.push({
          id: f._id.toString(),
          name: f.name,
          lat: f.location.coordinates[1],
          lng: f.location.coordinates[0],
          price: f.basePricePerHour,
          distance: Math.round(dist * 10) / 10,
          availability: avail,
          type: f.type,
          amenities: f.amenities || [],
          avgSearchTime: avail > 70 ? 3 : avail > 40 ? 8 : 15,
          fromDB: true,
        });
      }
    }
  } catch (_) {}

  // Compute raw values
  const prices = options.map((o) => o.price * (destProfile.priceWeight || 1));
  const distances = options.map((o) => o.distance * (destProfile.distanceWeight || 1));
  const searchTimes = options.map((o) => o.avgSearchTime);
  const availabilities = options.map((o) => o.availability);

  // Normalise (0=best, 1=worst for cost/distance/search; inverted for availability)
  const nPrice = minMaxNorm(prices);
  const nDist = minMaxNorm(distances);
  const nSearch = minMaxNorm(searchTimes);
  const nAvail = minMaxNorm(availabilities).map((v) => 1 - v); // invert: high avail = low score (good)

  // Preference/familiarity score
  const freqIds = profile.frequentFacilities.map((f) => f.id);
  const nPref = options.map((o) => {
    const freqIdx = freqIds.indexOf(o.id);
    return freqIdx >= 0 ? Math.max(0, 1 - freqIdx * 0.2) : 0;
  });
  const nPrefNorm = minMaxNorm(nPref).map((v) => 1 - v);

  // Compute composite score (lower = better)
  const scored = options.map((o, i) => {
    const score =
      weights.cost * nPrice[i] +
      weights.distance * nDist[i] +
      weights.searchTime * nSearch[i] +
      weights.availability * nAvail[i] +
      weights.preference * nPrefNorm[i];

    // Determine reason
    let reason = 'Best overall balance';
    if (nPrice[i] <= 0.15) reason = 'Great price';
    else if (nDist[i] <= 0.15) reason = 'Very close by';
    else if (nAvail[i] <= 0.1) reason = 'Guaranteed availability';
    else if (nPrefNorm[i] <= 0.1 && freqIds.includes(o.id)) reason = 'Your frequent spot';
    if (timeConstraint === 'urgent' && nSearch[i] <= 0.1) reason = 'Fastest to find a spot';

    return {
      ...o,
      score: Math.round(score * 1000) / 1000,
      reason,
      estimatedTotalCost: o.price * (destProfile.expectedDuration || 2),
      walkingTimeMin: Math.round(o.distance * 12), // ~12 min per km walking
    };
  });

  scored.sort((a, b) => a.score - b.score);

  // Create category highlights
  const top = scored.slice(0, maxResults);
  const cheapest = [...scored].sort((a, b) => a.price - b.price).slice(0, 3);
  const closest = [...scored].sort((a, b) => a.distance - b.distance).slice(0, 3);
  const fastestAvailable = [...scored].sort((a, b) => a.avgSearchTime - b.avgSearchTime).slice(0, 3);
  const mostAvailable = [...scored].sort((a, b) => b.availability - a.availability).slice(0, 3);

  return {
    recommendations: top,
    categories: {
      bestOverall: top.slice(0, 3),
      cheapest,
      closest,
      fastestAvailable,
      mostAvailable,
    },
    userProfile: {
      type: profile.preferenceType,
      totalTrips: profile.totalTrips,
      frequentSpots: profile.frequentFacilities.slice(0, 3),
    },
    context: {
      destination,
      tripPurpose,
      timeConstraint,
      appliedWeights: weights,
    },
  };
}

/* ────────── HAVERSINE DISTANCE (km) ────────── */

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

module.exports = {
  getRecommendations,
  getUserProfile,
  updateUserProfile,
  CITY_PARKING,
  DESTINATION_PROFILES,
  TRIP_PURPOSE_WEIGHTS,
};
