const reservationService = require('../services/reservationService');
const { sendJSON, sendError } = require('../utils/responseHelper');

async function create(req, res) {
  try {
    const body = req.body || {};
    let { facilityId, spaceId, vehiclePlate, startTime, endTime, priceAtBooking } = body;
    if (req.user && req.user.role === 'driver' && req.user.vehiclePlates?.length && !vehiclePlate) {
      vehiclePlate = req.user.vehiclePlates[0];
    }
    const reservation = await reservationService.createReservation({
      facilityId,
      spaceId,
      vehiclePlate,
      startTime: startTime ? new Date(startTime) : undefined,
      endTime: endTime ? new Date(endTime) : undefined,
      priceAtBooking,
    });
    sendJSON(res, 201, { success: true, reservation });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function confirm(req, res, params) {
  try {
    const body = req.body || {};
    const paymentIntentId = body.paymentIntentId;
    const reservation = await reservationService.confirmReservation(params.id, paymentIntentId);
    sendJSON(res, 200, { success: true, reservation });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function cancel(req, res, params) {
  try {
    const body = req.body || {};
    const refundAmount = body.refundAmount != null ? Number(body.refundAmount) : 0;
    const reservation = await reservationService.cancelReservation(params.id, refundAmount);
    sendJSON(res, 200, { success: true, reservation });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function checkIn(req, res, params) {
  try {
    const session = await reservationService.checkInReservation(params.id);
    sendJSON(res, 200, { success: true, session });
  } catch (error) {
    sendError(res, 400, error.message);
  }
}

async function getUserReservations(req, res, query) {
  try {
    const role = req.user?.role;
    let vehiclePlate = query.vehiclePlate;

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
        sendJSON(res, 200, { success: true, reservations: [] });
        return;
      }
      const status = query.status || null;
      const reservations = await reservationService.getUserReservations(vehiclePlate, status);
      sendJSON(res, 200, { success: true, reservations });
    } else {
      // Non-driver roles (admin, operator, attendant, etc.): return all reservations
      const filters = {};
      if (vehiclePlate) filters.vehiclePlate = vehiclePlate;
      if (query.status) filters.status = query.status;
      if (query.facilityId) filters.facilityId = query.facilityId;
      const reservations = await reservationService.getAllReservations(filters);
      sendJSON(res, 200, { success: true, reservations });
    }
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

async function getUpcoming(req, res, query) {
  try {
    const facilityId = query.facilityId || null;
    const reservations = await reservationService.getUpcomingReservations(facilityId);
    sendJSON(res, 200, { success: true, reservations });
  } catch (error) {
    sendError(res, 500, error.message);
  }
}

module.exports = {
  create,
  confirm,
  cancel,
  checkIn,
  getUserReservations,
  getUpcoming,
};
