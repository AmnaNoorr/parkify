/**
 * Role labels (Admin, Operator, Officer, Driver) and permissions.
 * Backend enforces same rules; this drives UI visibility only.
 */
export const ROLE_LABELS = {
  city_planner: 'Admin',
  facility_manager: 'Operator',
  enforcement_officer: 'Officer',
  driver: 'Driver',
};

export const ROLES = {
  ADMIN: 'city_planner',
  OPERATOR: 'facility_manager',
  OFFICER: 'enforcement_officer',
  DRIVER: 'driver',
};

/** Who can access facilities list, create, edit */
export function canAccessFacilities(role) {
  return role === ROLES.ADMIN || role === ROLES.OPERATOR;
}

/** Only Admin can delete a facility */
export function canDeleteFacility(role) {
  return role === ROLES.ADMIN;
}

/** Who can manage spaces (create, update status, delete) */
export function canAccessSpaces(role) {
  return role === ROLES.ADMIN || role === ROLES.OPERATOR;
}

/** Who can access analytics */
export function canAccessAnalytics(role) {
  return role === ROLES.ADMIN || role === ROLES.OPERATOR;
}

/** Who can report a new violation */
export function canReportViolation(role) {
  return role === ROLES.OFFICER;
}

/** Who can update violation status (verify, reject, etc.) */
export function canUpdateViolationStatus(role) {
  return role === ROLES.OFFICER;
}

/** Who can create reservations (drivers book for themselves) */
export function canCreateReservation(role) {
  return role === ROLES.DRIVER;
}

/** Who can start a parking session */
export function canStartSession(role) {
  return role === ROLES.DRIVER;
}

/** Map, Search: all roles */
export function canAccessMap(role) {
  return !!role;
}

/** Violations list, view detail, pay, appeal: all. Report/update status: officer only. */
export function canAccessViolations(role) {
  return !!role;
}

/** Reservations list (own for driver; broader for admin/operator) */
export function canAccessReservations(role) {
  return !!role;
}

/** Sessions list */
export function canAccessSessions(role) {
  return !!role;
}

/** Check if user has any of the given roles */
export function hasRole(user, ...roles) {
  return user && roles.includes(user.role);
}
