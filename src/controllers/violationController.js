const violationService = require('../services/violationService');
const uploadService = require('../services/uploadService');
const { parseForm } = require('../utils/fileParser');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function report(req, res) {
  try {
    const contentType = (req.headers['content-type'] || '').toLowerCase();
    let violationData = {};
    if (contentType.includes('multipart/form-data')) {
      const { fields, files } = await parseForm(req);
      violationData = {
        type: fields.type,
        vehiclePlate: fields.vehiclePlate,
        facilityId: fields.facilityId || undefined,
        spaceId: fields.spaceId || undefined,
        reportedBy: fields.reportedBy,
        fineAmount: fields.fineAmount != null ? Number(fields.fineAmount) : undefined,
        notes: fields.notes,
      };
      if (fields.location) {
        try {
          violationData.location = JSON.parse(fields.location);
        } catch (_) {}
      }
      if (files.photo && (files.photo.filepath || files.photo.path)) {
        try {
          const path = files.photo.filepath || files.photo.path;
          const { url } = await uploadService.uploadImage(path);
          violationData.photoUrl = url;
        } catch (err) {
          sendError(res, 400, `Photo upload failed: ${err.message}`);
          return;
        }
      }
    } else {
      violationData = req.body || {};
    }
    const violation = await violationService.reportViolation(violationData);
    sendJSON(res, 201, { success: true, violation });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function getById(req, res, params) {
  try {
    const violation = await violationService.getViolationById(params.id);
    if (!violation) {
      sendError(res, 404, 'Violation not found');
      return;
    }
    sendJSON(res, 200, { success: true, violation });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getAll(req, res, query) {
  try {
    const filters = {};
    if (req.tenantId != null) filters.tenantId = req.tenantId;
    if (query.status) filters.status = query.status;
    if (query.type) filters.type = query.type;
    if (query.facilityId) filters.facilityId = query.facilityId;
    if (query.vehiclePlate) filters.vehiclePlate = query.vehiclePlate;
    // For drivers, filter violations by their vehicle plates
    if (req.user && req.user.role === 'driver' && req.user.vehiclePlates?.length) {
      filters.vehiclePlates = req.user.vehiclePlates.map((p) => (p || '').toUpperCase().trim());
    }
    if (query.startDate || query.endDate) {
      filters.dateRange = {};
      if (query.startDate) filters.dateRange.start = query.startDate;
      if (query.endDate) filters.dateRange.end = query.endDate;
    }
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
    const result = await violationService.getAllViolations(filters, page, limit);
    sendJSON(res, 200, { success: true, ...result });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function updateStatus(req, res, params) {
  try {
    const body = req.body || {};
    const { status, notes } = body;
    if (!status) {
      sendError(res, 400, 'status is required');
      return;
    }
    const violation = await violationService.updateViolationStatus(params.id, status, notes || '');
    sendJSON(res, 200, { success: true, violation });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function processPayment(req, res, params) {
  try {
    const body = req.body || {};
    const paymentIntentId = body.paymentIntentId;
    const violation = await violationService.processPayment(params.id, paymentIntentId);
    sendJSON(res, 200, { success: true, violation });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function fileAppeal(req, res, params) {
  try {
    const body = req.body || {};
    const appealReason = body.appealReason;
    const violation = await violationService.fileAppeal(params.id, appealReason);
    sendJSON(res, 200, { success: true, violation });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function getStats(req, res, query) {
  try {
    const filters = {};
    if (req.tenantId != null) filters.tenantId = req.tenantId;
    if (query.facilityId) filters.facilityId = query.facilityId;
    if (query.startDate || query.endDate) {
      filters.dateRange = {};
      if (query.startDate) filters.dateRange.start = query.startDate;
      if (query.endDate) filters.dateRange.end = query.endDate;
    }
    const stats = await violationService.getViolationStats(filters);
    sendJSON(res, 200, { success: true, stats });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getHotspots(req, res, query) {
  try {
    const startDate = query.startDate;
    const endDate = query.endDate;
    if (!startDate || !endDate) {
      sendError(res, 400, 'startDate and endDate are required');
      return;
    }
    const tenantId = req.tenantId || null;
    const hotspots = await violationService.getHotspots(startDate, endDate, tenantId);
    sendJSON(res, 200, { success: true, hotspots });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getRepeatOffenders(req, res, query) {
  try {
    const minViolations = parseInt(query.minViolations, 10) || 3;
    const tenantId = req.tenantId || null;
    const offenders = await violationService.getRepeatOffenders(minViolations, tenantId);
    sendJSON(res, 200, { success: true, offenders });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

module.exports = {
  report,
  getById,
  getAll,
  updateStatus,
  processPayment,
  fileAppeal,
  getStats,
  getHotspots,
  getRepeatOffenders,
};
