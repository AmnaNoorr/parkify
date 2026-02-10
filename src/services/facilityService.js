const mongoose = require('mongoose');
const Facility = require('../models/Facility');
const Space = require('../models/Space');
const Session = require('../models/Session');

async function createFacility(facilityData) {
  const required = ['tenant', 'zone', 'name', 'type', 'address', 'location', 'totalCapacity', 'basePricePerHour'];
  for (const field of required) {
    if (facilityData[field] === undefined || facilityData[field] === null) {
      throw new Error(`Missing required field: ${field}`);
    }
  }
  if (!Array.isArray(facilityData.location?.coordinates) || facilityData.location.coordinates.length < 2) {
    throw new Error('location.coordinates must be [longitude, latitude]');
  }
  const facility = await Facility.create({
    ...facilityData,
    location: {
      type: 'Point',
      coordinates: facilityData.location.coordinates,
    },
  });
  return Facility.findById(facility._id).populate('zone tenant');
}

async function getFacilityById(id) {
  const facility = await Facility.findById(id).populate('zone tenant');
  return facility || null;
}

async function getAllFacilities(filters = {}, page = 1, limit = 20) {
  const query = {};
  if (filters.tenantId) query.tenant = filters.tenantId;
  if (filters.zoneId) query.zone = filters.zoneId;
  if (filters.type) query.type = filters.type;
  if (filters.amenities && filters.amenities.length) query.amenities = { $all: filters.amenities };

  const total = await Facility.countDocuments(query);
  const facilities = await Facility.find(query)
    .populate('zone tenant')
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();

  return {
    facilities,
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
  };
}

async function searchNearby(longitude, latitude, radiusKm = 5, filters = {}) {
  const maxDistanceMeters = radiusKm * 1000;
  let query = Facility.find({
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: maxDistanceMeters,
      },
    },
  });
  if (filters.type) query = query.where('type').equals(filters.type);
  if (filters.amenities && filters.amenities.length) query = query.where('amenities').all(filters.amenities);
  if (filters.priceRange) {
    if (filters.priceRange.min != null) query = query.where('basePricePerHour').gte(filters.priceRange.min);
    if (filters.priceRange.max != null) query = query.where('basePricePerHour').lte(filters.priceRange.max);
  }
  const facilities = await query.lean();
  const withDistance = [];
  for (const f of facilities) {
    const dist = getDistanceKm(latitude, longitude, f.location.coordinates[1], f.location.coordinates[0]);
    let currentPrice = f.basePricePerHour;
    try {
      const doc = await Facility.findById(f._id);
      if (doc && typeof doc.calculateCurrentPrice === 'function') {
        currentPrice = await doc.calculateCurrentPrice(1, new Date().getHours());
      }
    } catch (_) {}
    withDistance.push({ facility: f, distance: dist, currentPrice });
  }
  return withDistance;
}

function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function updateFacility(id, updateData, tenantId = null) {
  const doc = await Facility.findById(id);
  if (!doc) return null;
  if (tenantId != null && doc.tenant && doc.tenant.toString() !== tenantId) return null;
  const facility = await Facility.findByIdAndUpdate(id, updateData, { new: true }).populate('zone tenant');
  return facility;
}

async function deleteFacility(id, tenantId = null) {
  const doc = await Facility.findById(id);
  if (!doc) return null;
  if (tenantId != null && doc.tenant && doc.tenant.toString() !== tenantId) return null;
  const facility = await Facility.findByIdAndDelete(id);
  return facility;
}

async function getFacilityStats(id) {
  const spaces = await Space.find({ facility: id }).lean();
  const totalSpaces = spaces.length;
  const available = spaces.filter((s) => s.currentStatus === 'available').length;
  const occupied = spaces.filter((s) => s.currentStatus === 'occupied').length;
  const reserved = spaces.filter((s) => s.currentStatus === 'reserved').length;
  const outOfService = spaces.filter((s) => s.currentStatus === 'out_of_service').length;
  const facilityObjId = mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id;
  const revenueResult = await Session.aggregate([
    { $lookup: { from: 'spaces', localField: 'space', foreignField: '_id', as: 'sp' } },
    { $unwind: '$sp' },
    { $match: { 'sp.facility': facilityObjId } },
    { $group: { _id: null, totalRevenue: { $sum: '$amountPaid' } } },
  ]);
  const totalRevenue = revenueResult[0]?.totalRevenue ?? 0;
  return {
    totalSpaces,
    available,
    occupied,
    reserved,
    outOfService,
    totalRevenue,
  };
}

module.exports = {
  createFacility,
  getFacilityById,
  getAllFacilities,
  searchNearby,
  updateFacility,
  deleteFacility,
  getFacilityStats,
};
