import { supabase } from '../lib/supabaseClient'

export default function NoCompany() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper px-6">
      <div className="bg-white border border-line rounded-md p-8 w-full max-w-sm text-center">
        <div className="font-display text-xl font-bold text-navy mb-2">Not linked to a company</div>
        <div className="text-sm text-inksoft mb-5">
          Your account is not part of any company on AuditPro yet. Ask your company administrator to send you an invite,
          or contact SentinelPro to have a company set up.
        </div>
        <button onClick={() => supabase.auth.signOut()} className="bg-navy text-white text-sm px-4 py-2 rounded">
          Sign out
        </button>
      </div>
    </div>
  )
}
