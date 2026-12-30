import { useEffect, useId, useState } from 'react'
import { listOrgDepartments, createOrgDepartment, canManageDepartments } from '../lib/orgDepartmentRepo'
import { friendlyError } from '../lib/friendlyError'

// A text box with the organisation's departments as suggestions. Any one-off value can still be typed.
// onChange(text, departmentId | null)
export default function DepartmentField({ organizationId, value, onChange, inputCls, placeholder = 'Select or type a department' }) {
  const listId = useId()
  const [depts, setDepts] = useState([])
  const [canAdd, setCanAdd] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    let alive = true
    listOrgDepartments(organizationId).then((d) => alive && setDepts(d))
    canManageDepartments(organizationId).then((ok) => alive && setCanAdd(ok))
    return () => { alive = false }
  }, [organizationId])

  const typed = (value || '').trim()
  const match = depts.find((d) => d.name.toLowerCase() === typed.toLowerCase())

  const handleChange = (e) => {
    setMsg('')
    const text = e.target.value
    const hit = depts.find((d) => d.name.toLowerCase() === text.trim().toLowerCase())
    onChange(text, hit ? hit.id : null)
  }

  const saveToList = async () => {
    try {
      const row = await createOrgDepartment(organizationId, typed)
      setDepts((prev) => (prev.some((d) => d.id === row.id) ? prev : [...prev, row].sort((a, b) => a.name.localeCompare(b.name))))
      onChange(row.name, row.id)
      setMsg('Added to the department list.')
    } catch (err) {
      setMsg(friendlyError(err))
    }
  }

  return (
    <div>
      <input className={inputCls} list={listId} value={value || ''} onChange={handleChange} placeholder={placeholder} />
      <datalist id={listId}>
        {depts.map((d) => <option key={d.id} value={d.name} />)}
      </datalist>
      {organizationId && canAdd && typed && !match && (
        <button type="button" onClick={saveToList} className="text-[11px] text-navy2 underline mt-1">
          + Save "{typed}" to the department list
        </button>
      )}
      {msg && <div className="text-[10.5px] text-inksoft mt-1">{msg}</div>}
    </div>
  )
}
