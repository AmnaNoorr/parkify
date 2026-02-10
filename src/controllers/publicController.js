const facilityService = require('../services/facilityService');
const { sendJSON, sendError } = require('../utils/responseHelper');

/** Public nearby search - no auth required (for guest/public map) */
async function nearby(req, res) {
  try {
    const query = req.query || {};
    const lat = parseFloat(query.lat);
    const lng = parseFloat(query.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      sendError(res, 400, 'Valid lat and lng are required');
      return;
    }
    const radius = parseFloat(query.radius) || 5;
    const filters = {};
    if (query.type) filters.type = query.type;
    const results = await facilityService.searchNearby(lng, lat, radius, filters);
    sendJSON(res, 200, { success: true, results });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

module.exports = { nearby };
