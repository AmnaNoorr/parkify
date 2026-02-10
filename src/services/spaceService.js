const Facility = require('../models/Facility');
const Space = require('../models/Space');
const OccupancyLog = require('../models/OccupancyLog');
const Session = require('../models/Session');
const Reservation = require('../models/Reservation');
const { emitSpaceUpdate, emitFacilityUpdate } = require('../websocket/socket');

async function createSpace(facilityId, spaceData, tenantId = null) {
  const facility = await Facility.findById(facilityId);
  if (!facility) throw new Error('Facility not found');
  if (tenantId != null && facility.tenant && facility.tenant.toString() !== tenantId) throw new Error('Not authorized for this facility');
  const space = await Space.create({ ...spaceData, facility: facilityId });
  await OccupancyLog.logStatusChange(space._id, facilityId, space.currentStatus || 'available', {});
  return Space.findById(space._id).populate('facility');
}

async function getSpaceById(id) {
  const space = await Space.findById(id).populate('facility');
  return space || null;
}

async function getSpacesByFacility(facilityId, filters = {}) {
  const query = { facility: facilityId };
  if (filters.type) query.type = filters.type;
  if (filters.currentStatus) query.currentStatus = filters.currentStatus;
  if (filters.floorLevel != null) query.floorLevel = filters.floorLevel;
  return Space.find(query).populate('facility');
}

async function updateSpaceStatus(spaceId, newStatus, metadata = {}, tenantId = null) {
  const space = await Space.findById(spaceId).populate('facility');
  if (!space) throw new Error('Space not found');
  if (tenantId != null && space.facility && space.facility.tenant && space.facility.tenant.toString() !== tenantId) throw new Error('Not authorized for this space');
  space.currentStatus = newStatus;
  space.statusUpdatedAt = new Date();
  await space.save();
  await OccupancyLog.logStatusChange(spaceId, space.facility, newStatus, metadata);
  const facilityId = space.facility.toString ? space.facility.toString() : space.facility;
  emitSpaceUpdate(facilityId, spaceId, newStatus, { identifier: space.identifier });
  return Space.findById(spaceId).populate('facility');
}

async function bulkUpdateStatus(spaceIds, newStatus, tenantId = null) {
  let query = { _id: { $in: spaceIds } };
  if (tenantId) {
    const facilities = await Facility.find({ tenant: tenantId }).distinct('_id');
    query.facility = { $in: facilities };
  }
  const result = await Space.updateMany(query, { currentStatus: newStatus, statusUpdatedAt: new Date() });
  const spaces = await Space.find({ _id: { $in: spaceIds } }).lean();
  await Promise.all(spaces.map((s) => OccupancyLog.logStatusChange(s._id, s.facility, newStatus, {})));
  const facilityIds = [...new Set(spaces.map((s) => (s.facility && s.facility.toString ? s.facility.toString() : s.facility)))];
  facilityIds.forEach((facilityId) => {
    const changedSpaces = spaces.filter((s) => (s.facility && s.facility.toString ? s.facility.toString() : s.facility) === facilityId);
    emitFacilityUpdate(facilityId, { spaces: changedSpaces.map((s) => ({ spaceId: s._id, identifier: s.identifier, status: newStatus })) });
  });
  return { modifiedCount: result.modifiedCount };
}

async function getAvailableSpaces(facilityId, type = null) {
  const query = { facility: facilityId, currentStatus: 'available' };
  if (type) query.type = type;
  return Space.find(query);
}

async function deleteSpace(id, tenantId = null) {
  const space = await Space.findById(id).populate('facility');
  if (!space) return null;
  if (tenantId != null && space.facility && space.facility.tenant && space.facility.tenant.toString() !== tenantId) return null;
  const activeSession = await Session.getActiveSession(id);
  if (activeSession) throw new Error('Space has an active session');
  const upcoming = await Reservation.findOne({
    space: id,
    status: { $in: ['pending', 'confirmed'] },
    startTime: { $gt: new Date() },
  });
  if (upcoming) throw new Error('Space has upcoming reservation');
  const deleted = await Space.findByIdAndDelete(id);
  return deleted;
}

module.exports = {
  createSpace,
  getSpaceById,
  getSpacesByFacility,
  updateSpaceStatus,
  bulkUpdateStatus,
  getAvailableSpaces,
  deleteSpace,
};
