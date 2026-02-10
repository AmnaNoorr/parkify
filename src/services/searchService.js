const Facility = require('../models/Facility');
const Space = require('../models/Space');
const Reservation = require('../models/Reservation');
const predictionService = require('./predictionService');
const Session = require('../models/Session');

async function searchParkingSpaces(searchParams) {
  const {
    location: { longitude, latitude },
    radiusKm = 5,
    filters = {},
    sort = 'distance',
    page = 1,
    limit = 20,
  } = searchParams;

  const maxDistanceMeters = radiusKm * 1000;
  const pipeline = [
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [longitude, latitude] },
        maxDistance: maxDistanceMeters,
        distanceField: 'distance',
        spherical: true,
      },
    },
  ];

  const matchStage = {};
  if (filters.facilityType && filters.facilityType.length) matchStage.type = { $in: filters.facilityType };
  if (filters.priceRange) {
    matchStage.basePricePerHour = {};
    if (filters.priceRange.min != null) matchStage.basePricePerHour.$gte = filters.priceRange.min;
    if (filters.priceRange.max != null) matchStage.basePricePerHour.$lte = filters.priceRange.max;
  }
  if (filters.amenities && filters.amenities.length) matchStage.amenities = { $all: filters.amenities };
  if (Object.keys(matchStage).length) pipeline.push({ $match: matchStage });

  pipeline.push({
    $lookup: {
      from: 'spaces',
      let: { fid: '$_id' },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ['$facility', '$$fid'] },
            currentStatus: 'available',
            ...(filters.spaceType && filters.spaceType.length ? { type: { $in: filters.spaceType } } : {}),
          },
        },
        { $count: 'availableSpaces' },
      ],
      as: 'spaceCount',
    },
  });
  pipeline.push({
    $addFields: {
      availableSpaces: { $ifNull: [{ $arrayElemAt: ['$spaceCount.availableSpaces', 0] }, 0] },
    },
  });
  pipeline.push({ $project: { spaceCount: 0 } });

  if (filters.availabilityType === 'immediate') {
    pipeline.push({ $match: { availableSpaces: { $gt: 0 } } });
  }

  const sortStage = {};
  if (sort === 'distance') sortStage.distance = 1;
  else if (sort === 'basePricePerHour') sortStage.basePricePerHour = 1;
  else if (sort === 'availableSpaces') sortStage.availableSpaces = -1;
  else sortStage.distance = 1;
  pipeline.push({ $sort: sortStage });

  const countPipeline = [...pipeline, { $count: 'total' }];
  const [countResult] = await Facility.aggregate(countPipeline);
  const total = countResult?.total ?? 0;

  pipeline.push({ $skip: (page - 1) * limit });
  pipeline.push({ $limit: limit });

  const rawResults = await Facility.aggregate(pipeline);
  const pages = Math.ceil(total / limit) || 1;
  const results = rawResults.map((r) => {
    const { distance, availableSpaces, spaceCount, ...facility } = r;
    return {
      facility,
      distance: r.distance,
      availableSpaces: r.availableSpaces ?? 0,
      estimatedPrice: r.basePricePerHour,
    };
  });

  return { results, total, page, pages };
}

async function getRecommendations(location, userPreferences = {}, destination = null) {
  const { longitude, latitude } = location;
  const vehiclePlate = userPreferences.vehiclePlate;
  const targetTime = userPreferences.targetTime ? new Date(userPreferences.targetTime) : new Date();
  const { results } = await searchParkingSpaces({
    location: { longitude, latitude },
    radiusKm: 10,
    limit: 50,
    sort: 'distance',
  });

  if (!results.length) return [];

  const withCapacity = results.filter((r) => r.facility && r.facility.totalCapacity > 0);
  let userPastFacilityIds = [];
  if (vehiclePlate) {
    const sessions = await Session.find({ vehiclePlate: vehiclePlate.toUpperCase() })
      .populate('space')
      .lean();
    userPastFacilityIds = [...new Set(sessions.map((s) => s.space?.facility?.toString()).filter(Boolean))];
  }

  const minPrice = Math.min(...withCapacity.map((r) => r.facility.basePricePerHour || 0));
  const maxPrice = Math.max(...withCapacity.map((r) => r.facility.basePricePerHour || 0));
  const maxDistance = Math.max(...withCapacity.map((r) => r.distance || 0), 1);
  const weights = userPreferences.weights || { price: 0.4, distance: 0.4, availability: 0.2 };

  const scored = await Promise.all(
    withCapacity.map(async (r) => {
      const f = r.facility;
      let availabilityScore = f.totalCapacity > 0 ? (r.availableSpaces || 0) / f.totalCapacity : 0;
      try {
        const predictedAvailable = await predictionService.predictAvailability(f._id, targetTime);
        const predictedScore = f.totalCapacity > 0 ? predictedAvailable / f.totalCapacity : 0;
        availabilityScore = 0.5 * availabilityScore + 0.5 * predictedScore;
      } catch (_) {}
      const normalizedPrice = maxPrice !== minPrice ? (f.basePricePerHour - minPrice) / (maxPrice - minPrice) : 0.5;
      const normalizedDistance = r.distance / maxDistance;
      let familiarityBonus = userPastFacilityIds.includes(f._id.toString()) ? 0.1 : 0;
      let reason = 'Best price-distance balance';
      if (familiarityBonus > 0) reason = 'Most familiar';
      else if (availabilityScore > 0.8) reason = 'Guaranteed availability';
      const score =
        weights.price * (1 - normalizedPrice) +
        weights.distance * (1 - normalizedDistance) +
        weights.availability * availabilityScore +
        familiarityBonus;
      return { ...r, score, reason };
    })
  );

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5);
}

module.exports = { searchParkingSpaces, getRecommendations };
