import { useEffect, useState } from 'react'
import { listOrgDepartments, createOrgDepartment, renameOrgDepartment, deleteOrgDepartment } from '../lib/orgDepartmentRepo'
import { friendlyError } from '../lib/friendlyError'

const inputCls = 'px-2.5 py-2 border border-line rounded text-[13.5px] bg-[#FCFBF8] text-ink focus:outline focus:outline-2 focus:outline-gold'

export default function Departments({ organizationId }) {
  const [depts, setDepts] = useState([])
  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null) // { id, name }
  const [msg, setMsg] = useState('')

  const refresh = () => listOrgDepartments(organizationId).then(setDepts)
  useEffect(() => { refresh() }, [organizationId])

  const run = async (fn) => {
    setMsg('')
    try { await fn(); await refresh() } catch (err) { setMsg(friendlyError(err)) }
  }

  return (
    <div className="max-w-xl">
      <h2 className="font-display text-xl font-bold text-navy mb-1">Departments</h2>
      <p className="text-[12.5px] text-inksoft mb-4">
        These appear as suggestions wherever a department is asked for. People can still type a one-off value.
      </p>

      <div className="flex gap-2 mb-4">
        <input className={`${inputCls} flex-1`} value={name} onChange={(e) => setName(e.target.value)} placeholder="New department name" />
        <button
          disabled={!name.trim()}
          onClick={() => run(async () => { await createOrgDepartment(organizationId, name); setName('') })}
          className="bg-navy text-white text-[13px] px-4 rounded disabled:opacity-40"
        >
          Add
        </button>
      </div>

      {msg && <div className="text-[11.5px] text-major bg-majorbg border border-major rounded p-2 mb-3">{msg}</div>}

      <div className="bg-white border border-line rounded divide-y divide-line">
        {depts.length === 0 && <div className="p-4 text-[13px] text-inksoft">No departments yet.</div>}
        {depts.map((d) => (
          <div key={d.id} className="flex items-center gap-2 p-3">
            {editing?.id === d.id ? (
              <>
                <input className={`${inputCls} flex-1`} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                <button className="text-[12px] text-navy2 underline" onClick={() => run(async () => { await renameOrgDepartment(d.id, editing.name); setEditing(null) })}>Save</button>
                <button className="text-[12px] text-inksoft underline" onClick={() => setEditing(null)}>Cancel</button>
              </>
            ) : (
              <>
                <div className="flex-1 text-[13.5px] text-ink">{d.name}</div>
                <button className="text-[12px] text-navy2 underline" onClick={() => setEditing({ id: d.id, name: d.name })}>Rename</button>
                <button
                  className="text-[12px] text-major underline"
                  onClick={() => { if (window.confirm(`Remove "${d.name}" from the list? Existing records keep their text.`)) run(() => deleteOrgDepartment(d.id)) }}
                >
                  Remove
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
