const Zone = require('../models/Zone');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function list(req, res) {
  try {
    const query = req.query || {};
    const filter = {};
    if (query.tenantId) filter.tenant = query.tenantId;
    if (query.type) filter.type = query.type;
    const zones = await Zone.find(filter).populate('tenant').lean();
    sendJSON(res, 200, { success: true, zones });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getById(req, res) {
  try {
    const zone = await Zone.findById(req.params.id).populate('tenant');
    if (!zone) return sendError(res, 404, 'Zone not found');
    sendJSON(res, 200, { success: true, zone });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function create(req, res) {
  try {
    const body = req.body || {};
    if (!body.tenant || !body.name || !body.type) return sendError(res, 400, 'tenant, name, type required');
    const zone = await Zone.create(body);
    sendJSON(res, 201, { success: true, zone });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function update(req, res) {
  try {
    const zone = await Zone.findByIdAndUpdate(req.params.id, req.body || {}, { new: true }).populate('tenant');
    if (!zone) return sendError(res, 404, 'Zone not found');
    sendJSON(res, 200, { success: true, zone });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

module.exports = { list, getById, create, update };
