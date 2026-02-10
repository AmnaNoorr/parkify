const searchService = require('../services/searchService');
const Facility = require('../models/Facility');
const { sendJSON, sendError } = require('../utils/responseHelper');

function parseFilters(filtersStr) {
  if (!filtersStr) return {};
  try {
    return typeof filtersStr === 'string' ? JSON.parse(filtersStr) : filtersStr;
  } catch {
    return {};
  }
}

async function searchSpaces(req, res, query) {
  try {
    // Support city-based search: if city is provided, search by address text
    if (query.city) {
      const cityRegex = new RegExp(query.city.trim(), 'i');
      const page = Math.max(1, parseInt(query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
      const total = await Facility.countDocuments({ address: cityRegex });
      const facilities = await Facility.find({ address: cityRegex })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean();
      const results = facilities.map((f) => ({
        facility: f,
        distance: null,
        availableSpaces: 0,
        estimatedPrice: f.basePricePerHour,
      }));
      sendJSON(res, 200, { success: true, results, total, page, pages: Math.ceil(total / limit) || 1 });
      return;
    }

    const lat = parseFloat(query.lat);
    const lng = parseFloat(query.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      sendError(res, 400, 'Valid lat and lng are required');
      return;
    }
    const radiusKm = parseFloat(query.radius) || 5;
    const filters = parseFilters(query.filters);
    const sort = query.sort || 'distance';
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
    const searchParams = {
      location: { longitude: lng, latitude: lat },
      radiusKm,
      filters,
      sort,
      page,
      limit,
    };
    const result = await searchService.searchParkingSpaces(searchParams);
    sendJSON(res, 200, { success: true, ...result });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getRecommendations(req, res, query) {
  try {
    const lat = parseFloat(query.lat);
    const lng = parseFloat(query.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      sendError(res, 400, 'Valid lat and lng are required');
      return;
    }
    const preferences = parseFilters(query.preferences);
    const recommendations = await searchService.getRecommendations(
      { longitude: lng, latitude: lat },
      preferences
    );
    sendJSON(res, 200, { success: true, recommendations });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

module.exports = {
  searchSpaces,
  getRecommendations,
};
