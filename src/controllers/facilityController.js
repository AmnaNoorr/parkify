const facilityService = require('../services/facilityService');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function create(req, res) {
  try {
    const body = req.body || {};
    if (req.user && req.user.role === 'facility_manager' && req.user.tenant && body.tenant == null) {
      body.tenant = req.user.tenant;
    }
    const facility = await facilityService.createFacility(body);
    sendJSON(res, 201, { success: true, facility });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function getById(req, res, params) {
  try {
    const id = params.id;
    const facility = await facilityService.getFacilityById(id);
    if (!facility) {
      sendError(res, 404, 'Facility not found');
      return;
    }
    sendJSON(res, 200, { success: true, facility });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getAll(req, res) {
  try {
    const query = req.query || {};
    const filters = {
      tenantId: req.tenantId != null ? req.tenantId : query.tenantId,
      zoneId: query.zoneId,
      type: query.type,
      amenities: query.amenities ? (Array.isArray(query.amenities) ? query.amenities : query.amenities.split(',')) : undefined,
    };
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
    const result = await facilityService.getAllFacilities(filters, page, limit);
    sendJSON(res, 200, { success: true, data: result });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function searchNearby(req, res) {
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
    if (query.amenities) filters.amenities = query.amenities.split(',').filter(Boolean);
    if (query.minPrice != null) filters.priceRange = { ...filters.priceRange, min: parseFloat(query.minPrice) };
    if (query.maxPrice != null) filters.priceRange = { ...filters.priceRange, max: parseFloat(query.maxPrice) };
    const results = await facilityService.searchNearby(lng, lat, radius, filters);
    sendJSON(res, 200, { success: true, results });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function update(req, res, params) {
  try {
    const id = params.id;
    const body = req.body || {};
    const tenantId = req.tenantId || null;
    const facility = await facilityService.updateFacility(id, body, tenantId);
    if (!facility) {
      sendError(res, 404, 'Facility not found');
      return;
    }
    sendJSON(res, 200, { success: true, facility });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function deleteFacility(req, res, params) {
  try {
    const id = params.id;
    const tenantId = req.tenantId || null;
    const facility = await facilityService.deleteFacility(id, tenantId);
    if (!facility) {
      sendError(res, 404, 'Facility not found');
      return;
    }
    sendJSON(res, 200, { success: true, message: 'Facility deleted' });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getStats(req, res, params) {
  try {
    const id = params.id;
    const stats = await facilityService.getFacilityStats(id);
    sendJSON(res, 200, { success: true, stats });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

module.exports = {
  create,
  getById,
  getAll,
  searchNearby,
  update,
  delete: deleteFacility,
  getStats,
};
