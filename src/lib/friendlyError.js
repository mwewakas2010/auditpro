// Turns raw database/permission errors into messages a user can act on.
const BLOCKED = /row-level security|violates row-level|permission denied|not allowed|42501/i

export function isBlockedError(err) {
  const text = `${err?.message || ''} ${err?.code || ''} ${err?.details || ''}`
  return BLOCKED.test(text)
}

export function friendlyError(err) {
  if (isBlockedError(err)) {
    return 'Changes are not allowed right now. Your company account may be read-only (trial ended or subscription inactive), or your role does not permit editing. Please contact your company administrator.'
  }
  return err?.message || 'Save was rejected by the server.'
}
