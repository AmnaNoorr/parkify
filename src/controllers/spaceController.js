const spaceService = require('../services/spaceService');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function create(req, res) {
  try {
    const body = req.body || {};
    const { facilityId, ...spaceData } = body;
    if (!facilityId) {
      sendError(res, 400, 'facilityId is required');
      return;
    }
    const tenantId = req.tenantId || null;
    const space = await spaceService.createSpace(facilityId, spaceData, tenantId);
    sendJSON(res, 201, { success: true, space });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function getById(req, res, params) {
  try {
    const space = await spaceService.getSpaceById(params.id);
    if (!space) {
      sendError(res, 404, 'Space not found');
      return;
    }
    sendJSON(res, 200, { success: true, space });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getByFacility(req, res, params, query) {
  try {
    const facilityId = params.facilityId;
    const filters = {};
    if (query.type) filters.type = query.type;
    if (query.currentStatus) filters.currentStatus = query.currentStatus;
    if (query.floorLevel != null) filters.floorLevel = parseInt(query.floorLevel, 10);
    const spaces = await spaceService.getSpacesByFacility(facilityId, filters);
    sendJSON(res, 200, { success: true, spaces });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function updateStatus(req, res, params) {
  try {
    const body = req.body || {};
    const status = body.status;
    if (!status) {
      sendError(res, 400, 'status is required');
      return;
    }
    const tenantId = req.tenantId || null;
    const space = await spaceService.updateSpaceStatus(params.id, status, {}, tenantId);
    sendJSON(res, 200, { success: true, space });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function bulkUpdateStatus(req, res) {
  try {
    const body = req.body || {};
    const { spaceIds, status } = body;
    if (!Array.isArray(spaceIds) || !status) {
      sendError(res, 400, 'spaceIds (array) and status are required');
      return;
    }
    const tenantId = req.tenantId || null;
    const result = await spaceService.bulkUpdateStatus(spaceIds, status, tenantId);
    sendJSON(res, 200, { success: true, result });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function deleteSpace(req, res, params) {
  try {
    const tenantId = req.tenantId || null;
    const space = await spaceService.deleteSpace(params.id, tenantId);
    if (!space) {
      sendError(res, 404, 'Space not found');
      return;
    }
    sendJSON(res, 200, { success: true, message: 'Space deleted' });
  } catch (error) {
    if (error.message.includes('active session') || error.message.includes('upcoming reservation')) {
      sendError(res, 400, error.message);
    } else {
      sendError(res, 500, error.message);
    }
  }
}

module.exports = {
  create,
  getById,
  getByFacility,
  updateStatus,
  bulkUpdateStatus,
  deleteSpace,
};
