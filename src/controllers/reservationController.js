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
    let vehiclePlate = query.vehiclePlate;
    if (req.user && req.user.role === 'driver' && req.user.vehiclePlates?.length) {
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
      sendError(res, 400, 'vehiclePlate is required');
      return;
    }
    const status = query.status || null;
    const reservations = await reservationService.getUserReservations(vehiclePlate, status);
    sendJSON(res, 200, { success: true, reservations });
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
