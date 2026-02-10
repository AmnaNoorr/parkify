const sessionService = require('../services/sessionService');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function create(req, res) {
  try {
    const body = req.body || {};
    const { spaceId, vehiclePlate } = body;
    if (!spaceId || !vehiclePlate) {
      sendError(res, 400, 'spaceId and vehiclePlate are required');
      return;
    }
    const session = await sessionService.createSession(spaceId, vehiclePlate);
    sendJSON(res, 201, { success: true, session });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function getActive(req, res, query) {
  try {
    const spaceId = query.spaceId;
    if (!spaceId) {
      sendError(res, 400, 'spaceId is required');
      return;
    }
    const session = await sessionService.getActiveSession(spaceId);
    sendJSON(res, 200, { success: true, session: session || null });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function checkOut(req, res, params) {
  try {
    const body = req.body || {};
    const paymentData = {
      pricePerHour: body.pricePerHour,
      stripePaymentIntentId: body.stripePaymentIntentId,
      amountPaid: body.amountPaid,
    };
    const session = await sessionService.checkOutSession(params.id, paymentData);
    sendJSON(res, 200, { success: true, session });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function getUserSessions(req, res, query) {
  try {
    const role = req.user?.role;
    let vehiclePlate = query.vehiclePlate;
    const limit = Math.min(50, parseInt(query.limit, 10) || 20);

    if (role === 'driver') {
      // Driver: filter by their vehicle plates
      if (req.user.vehiclePlates?.length) {
        if (!vehiclePlate) vehiclePlate = req.user.vehiclePlates;
        else {
          const plate = (vehiclePlate || '').toUpperCase().trim();
          if (!req.user.vehiclePlates.map((p) => (p || '').toUpperCase()).includes(plate)) {
            sendError(res, 403, 'Not authorized for this vehicle');
            return;
          }
          vehiclePlate = plate;
        }
      } else if (!vehiclePlate) {
        // Driver with no plates registered - return empty
        sendJSON(res, 200, { success: true, sessions: [] });
        return;
      }
      const sessions = await sessionService.getUserSessions(vehiclePlate, limit);
      sendJSON(res, 200, { success: true, sessions });
    } else {
      // Non-driver roles: return all sessions
      const filters = {};
      if (vehiclePlate) filters.vehiclePlate = vehiclePlate;
      if (query.active === 'true') filters.active = true;
      if (query.active === 'false') filters.active = false;
      const sessions = await sessionService.getAllSessions(filters, limit);
      sendJSON(res, 200, { success: true, sessions });
    }
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function extend(req, res, params) {
  try {
    const body = req.body || {};
    const additionalMinutes = body.additionalMinutes != null ? Number(body.additionalMinutes) : 0;
    const additionalPayment = body.additionalPayment != null ? Number(body.additionalPayment) : 0;
    const session = await sessionService.extendSession(params.id, additionalMinutes, additionalPayment);
    sendJSON(res, 200, { success: true, session });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

module.exports = {
  create,
  getActive,
  checkOut,
  getUserSessions,
  extend,
};
