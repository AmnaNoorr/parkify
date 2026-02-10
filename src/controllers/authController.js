const authService = require('../services/authService');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function register(req, res) {
  try {
    const body = req.body || {};
    const { user, token } = await authService.register(body);
    sendJSON(res, 201, { success: true, user, token });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function login(req, res) {
  try {
    const body = req.body || {};
    const { email, password } = body;
    const { user, token } = await authService.login(email, password);
    sendJSON(res, 200, { success: true, user, token });
  } catch (error) {
    sendError(res, 401, error.message);
  }
}

async function getProfile(req, res) {
  try {
    const user = req.user.toJSON ? req.user.toJSON() : req.user;
    sendJSON(res, 200, { success: true, user });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function updateProfile(req, res) {
  try {
    const body = req.body || {};
    const allowed = ['name', 'vehiclePlates', 'favoriteFacilityIds'];
    allowed.forEach((key) => {
      if (body[key] !== undefined) req.user[key] = body[key];
    });
    req.user.updatedAt = new Date();
    await req.user.save();
    const user = req.user.toJSON ? req.user.toJSON() : req.user;
    sendJSON(res, 200, { success: true, user });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

module.exports = { register, login, getProfile, updateProfile };
