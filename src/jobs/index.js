const cron = require('node-cron');
const sessionService = require('../services/sessionService');
const reservationService = require('../services/reservationService');
const Reservation = require('../models/Reservation');
const Violation = require('../models/Violation');
const OccupancyLog = require('../models/OccupancyLog');
const Space = require('../models/Space');

function startJobs() {
  cron.schedule('*/5 * * * *', async () => {
    try {
      const overstays = await sessionService.detectOverstays();
      for (const { session } of overstays) {
        try {
          await Violation.create({
            type: 'overstay',
            vehiclePlate: session.vehiclePlate,
            facility: session.space?.facility,
            space: session.space?._id,
            reportedAt: new Date(),
            status: 'pending',
            fineAmount: 50,
            notes: 'Auto-generated from overstay detection',
          });
        } catch (err) {
          console.error('Overstay violation create failed:', err.message);
        }
      }
      if (overstays.length) console.log('Overstay job: created', overstays.length, 'violations');
    } catch (err) {
      console.error('Overstay job error:', err.message);
    }
  });

  cron.schedule('*/10 * * * *', async () => {
    try {
      const now = new Date();
      const graceEnd = new Date(now.getTime() - 15 * 60 * 1000);
      const reservations = await Reservation.find({
        status: 'confirmed',
        endTime: { $lt: graceEnd },
      });
      for (const res of reservations) {
        try {
          await reservationService.markNoShow(res._id);
          console.log('Reservation no-show:', res._id);
        } catch (err) {
          console.error('Mark no-show failed:', err.message);
        }
      }
    } catch (err) {
      console.error('Reservation expiry job error:', err.message);
    }
  });

  cron.schedule('0 * * * *', async () => {
    try {
      const facilities = await Space.distinct('facility');
      const now = new Date();
      for (const facilityId of facilities) {
        const spaces = await Space.find({ facility: facilityId }).lean();
        for (const s of spaces) {
          await OccupancyLog.logStatusChange(s._id, facilityId, s.currentStatus || 'available', {
            hour: now.getHours(),
            dayOfWeek: now.getDay(),
          });
        }
      }
    } catch (err) {
      console.error('Occupancy logging job error:', err.message);
    }
  });

  cron.schedule('0 0 * * *', async () => {
    try {
      console.log('Daily analytics job ran at', new Date().toISOString());
    } catch (err) {
      console.error('Daily analytics job error:', err.message);
    }
  });

  console.log('Cron jobs started');
}

module.exports = { startJobs };
