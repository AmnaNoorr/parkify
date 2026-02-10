const Tenant = require('../models/Tenant');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function list(req, res) {
  try {
    const query = req.query || {};
    const filter = {};
    if (query.type) filter.type = query.type;
    const tenants = await Tenant.find(filter).lean();
    sendJSON(res, 200, { success: true, tenants });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getById(req, res) {
  try {
    const tenant = await Tenant.findById(req.params.id);
    if (!tenant) return sendError(res, 404, 'Tenant not found');
    sendJSON(res, 200, { success: true, tenant });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function create(req, res) {
  try {
    const body = req.body || {};
    if (!body.name || !body.type) return sendError(res, 400, 'name, type required');
    const tenant = await Tenant.create(body);
    sendJSON(res, 201, { success: true, tenant });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function update(req, res) {
  try {
    const tenant = await Tenant.findByIdAndUpdate(req.params.id, req.body || {}, { new: true });
    if (!tenant) return sendError(res, 404, 'Tenant not found');
    sendJSON(res, 200, { success: true, tenant });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

module.exports = { list, getById, create, update };
