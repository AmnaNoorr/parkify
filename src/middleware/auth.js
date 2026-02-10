const authService = require('../services/authService');
const User = require('../models/User');
const { sendError } = require('../utils/responseHelper');

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    sendError(res, 401, 'Not authorized, no token');
    return;
  }
  const token = authHeader.replace('Bearer ', '').trim();
  try {
    const decoded = authService.verifyToken(token);
    const user = await User.findById(decoded.id);
    if (!user) {
      sendError(res, 401, 'Not authorized, token failed');
      return;
    }
    req.user = user;
    next();
  } catch (err) {
    sendError(res, 401, 'Not authorized, token failed');
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      sendError(res, 401, 'Not authorized');
      return;
    }
    if (!roles.includes(req.user.role)) {
      sendError(res, 403, 'Not authorized for this role');
      return;
    }
    next();
  };
}

function checkTenantAccess(req, res, next) {
  if (!req.user) {
    sendError(res, 401, 'Not authorized');
    return;
  }
  if (req.user.role === 'city_planner') {
    req.tenantId = null;
  } else {
    req.tenantId = req.user.tenant ? req.user.tenant.toString() : null;
  }
  next();
}

module.exports = { authenticate, authorize, checkTenantAccess };
