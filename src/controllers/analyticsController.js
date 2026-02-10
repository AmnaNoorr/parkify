const analyticsService = require('../services/analyticsService');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function getOccupancy(req, res, query) {
  try {
    const facilityId = query.facilityId;
    const startDate = query.startDate;
    const endDate = query.endDate;
    if (!facilityId || !startDate || !endDate) {
      sendError(res, 400, 'facilityId, startDate, and endDate are required');
      return;
    }
    const tenantId = req.tenantId || null;
    const analytics = await analyticsService.getOccupancyAnalytics(facilityId, startDate, endDate, tenantId);
    if (!analytics) {
      sendError(res, 404, 'Facility not found or access denied');
      return;
    }
    sendJSON(res, 200, { success: true, analytics });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getRevenue(req, res, query) {
  try {
    const filters = {};
    if (req.tenantId != null) filters.tenantId = req.tenantId;
    if (query.facilityId) filters.facilityId = query.facilityId;
    if (query.startDate) filters.startDate = query.startDate;
    if (query.endDate) filters.endDate = query.endDate;
    const revenue = await analyticsService.getRevenueAnalytics(filters);
    sendJSON(res, 200, { success: true, revenue });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getFacilityPerformance(req, res, params, query) {
  try {
    const facilityId = params.facilityId;
    const period = query.period || '30d';
    const tenantId = req.tenantId || null;
    const performance = await analyticsService.getFacilityPerformance(facilityId, period, tenantId);
    if (!performance) {
      sendError(res, 404, 'Facility not found');
      return;
    }
    sendJSON(res, 200, { success: true, performance });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getDashboard(req, res) {
  try {
    const tenantId = req.tenantId || null;
    const dashboard = await analyticsService.getCityWideDashboard(tenantId);
    sendJSON(res, 200, { success: true, dashboard });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

module.exports = {
  getOccupancy,
  getRevenue,
  getFacilityPerformance,
  getDashboard,
};
