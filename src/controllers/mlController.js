const demandPredictionService = require('../services/demandPredictionService');
const recommendationService = require('../services/recommendationService');
const trafficService = require('../services/trafficService');
const { sendJSON, sendError } = require('../utils/responseHelper');

/* ─── DEMAND PREDICTION (Admin) ─── */

async function getDemandPrediction(req, res, params, query) {
  try {
    const facilityId = query.facilityId || null;
    const result = await demandPredictionService.getLatestPrediction(facilityId);
    sendJSON(res, 200, { success: true, ...result });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getDemandFull(req, res, params, query) {
  try {
    const facilityId = query.facilityId || null;
    const result = await demandPredictionService.predictDemand48h(facilityId);
    sendJSON(res, 200, { success: true, ...result });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

/* ─── RECOMMENDATION ENGINE (Driver) ─── */

async function getRecommendations(req, res, params, query) {
  try {
    const userId = req.user?._id?.toString() || 'anonymous';
    const lat = parseFloat(query.lat) || 33.6995;
    const lng = parseFloat(query.lng) || 73.0363;
    const destination = query.destination || null;
    const tripPurpose = query.tripPurpose || null;
    const timeConstraint = query.timeConstraint || null;
    const maxResults = parseInt(query.maxResults) || 10;

    const result = await recommendationService.getRecommendations({
      userId,
      location: { lat, lng },
      destination,
      tripPurpose,
      timeConstraint,
      maxResults,
    });
    sendJSON(res, 200, { success: true, ...result });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function recordSelection(req, res) {
  try {
    const userId = req.user?._id?.toString() || 'anonymous';
    const selection = req.body;
    if (!selection || !selection.id) {
      sendError(res, 400, 'Selection data with id is required');
      return;
    }
    const profile = recommendationService.updateUserProfile(userId, selection);
    sendJSON(res, 200, { success: true, profile });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getUserProfile(req, res) {
  try {
    const userId = req.user?._id?.toString() || 'anonymous';
    const profile = recommendationService.getUserProfile(userId);
    sendJSON(res, 200, { success: true, profile });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

/* ─── TRAFFIC CONGESTION (All authenticated) ─── */

async function getTrafficReport(req, res, params, query) {
  try {
    const hours = parseInt(query.hours) || 24;
    const report = await trafficService.getTrafficReport(hours);
    sendJSON(res, 200, { success: true, ...report });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getTrafficAlerts(req, res) {
  try {
    const alerts = trafficService.getDriverAlerts();
    sendJSON(res, 200, { success: true, alerts });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getAlternativeRoutes(req, res, params, query) {
  try {
    const area = query.area || null;
    const alternatives = trafficService.suggestAlternativeRoutes(area);
    sendJSON(res, 200, { success: true, alternatives });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getCorrelations(req, res) {
  try {
    const correlations = trafficService.computeCorrelations();
    sendJSON(res, 200, { success: true, correlations });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

module.exports = {
  getDemandPrediction,
  getDemandFull,
  getRecommendations,
  recordSelection,
  getUserProfile,
  getTrafficReport,
  getTrafficAlerts,
  getAlternativeRoutes,
  getCorrelations,
};
