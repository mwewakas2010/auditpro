import { supabase } from './supabaseClient'

const cacheKey = (orgId) => `ap_orgdepts_${orgId}`

function readCache(orgId) {
  try { return JSON.parse(localStorage.getItem(cacheKey(orgId)) || '[]') } catch { return [] }
}
function writeCache(orgId, rows) {
  try { localStorage.setItem(cacheKey(orgId), JSON.stringify(rows)) } catch { /* ignore */ }
}

// Returns [{ id, name }] for the organisation. Falls back to the last list saved on this device when offline.
export async function listOrgDepartments(organizationId) {
  if (!organizationId) return []
  try {
    const { data, error } = await supabase
      .from('organization_departments')
      .select('id, name')
      .eq('organization_id', organizationId)
      .order('name')
    if (error) throw error
    writeCache(organizationId, data)
    return data
  } catch {
    return readCache(organizationId)
  }
}

export async function createOrgDepartment(organizationId, name) {
  const clean = (name || '').trim()
  const { data, error } = await supabase
    .from('organization_departments')
    .insert({ organization_id: organizationId, name: clean })
    .select('id, name')
    .single()
  if (error) {
    if (error.code === '23505') {
      const { data: existing } = await supabase
        .from('organization_departments')
        .select('id, name')
        .eq('organization_id', organizationId)
        .ilike('name', clean)
        .maybeSingle()
      if (existing) return existing
    }
    throw error
  }
  return data
}

export async function renameOrgDepartment(id, name) {
  const { error } = await supabase.from('organization_departments').update({ name: (name || '').trim() }).eq('id', id)
  if (error) throw error
}

export async function deleteOrgDepartment(id) {
  const { error } = await supabase.from('organization_departments').delete().eq('id', id)
  if (error) throw error
}

// Managers, Admins and Platform Admins may maintain the list.
export async function canManageDepartments(organizationId) {
  if (!organizationId) return false
  try {
    const { data: isPa } = await supabase.rpc('is_platform_admin')
    if (isPa === true) return true
    const { data: userData } = await supabase.auth.getUser()
    const uid = userData?.user?.id
    if (!uid) return false
    const { data } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', organizationId)
      .eq('user_id', uid)
      .maybeSingle()
    return data?.role === 'admin' || data?.role === 'manager'
  } catch {
    return false
  }
}
