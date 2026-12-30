import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import { getMyOrganization } from './lib/orgRepo'
import { getInviteOrgName, redeemInvite } from './lib/orgInviteRepo'
import { isPlatformAdmin } from './lib/platformAdminRepo'
import Login from './components/Login.jsx'
import NoCompany from './components/NoCompany.jsx'
import JoinOrganization from './components/JoinOrganization.jsx'
import Shell from './components/Shell.jsx'
import SubscriberShell from './components/SubscriberShell.jsx'

function getInviteTokenFromUrl() {
  const params = new URLSearchParams(window.location.search)
  return params.get('invite')
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [org, setOrg] = useState(undefined)
  const [isAdmin, setIsAdmin] = useState(false)
  const [inviteToken] = useState(getInviteTokenFromUrl)
  const [inviteOrgName, setInviteOrgName] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!inviteToken) {
      setInviteOrgName(null)
      return
    }
    getInviteOrgName(inviteToken).then(setInviteOrgName).catch(() => setInviteOrgName(null))
  }, [inviteToken])

  useEffect(() => {
    if (!session) {
      setOrg(session === null ? null : undefined)
      return
    }
    ;(async () => {
      try {
        // Platform Admins always get the admin app, even if they also belong
        // to a company, so a company's billing state can never lock them out.
        const admin = await isPlatformAdmin()
        setIsAdmin(admin)
        if (admin) {
          setOrg(null)
          return
        }

        let myOrg = await getMyOrganization()

        // Signed in, no org yet, and arrived via a valid invite link -
        // join that organization instead of falling through to consultant mode.
        if (!myOrg && inviteToken && inviteOrgName) {
          try {
            await redeemInvite(inviteToken)
            myOrg = await getMyOrganization()
            window.history.replaceState({}, '', window.location.pathname)
          } catch {
            // invite was invalid/expired/used by the time we got here - fall through normally
          }
        }

        setOrg(myOrg)
      } catch {
        setOrg(null)
      }
    })()
  }, [session, inviteToken, inviteOrgName])

  if (session === undefined || (session && org === undefined) || (inviteToken && inviteOrgName === undefined)) {
    return <div className="min-h-screen flex items-center justify-center text-inksoft text-sm">Loading…</div>
  }

  if (!session) {
    if (inviteToken) {
      return (
        <JoinOrganization
          token={inviteToken}
          orgName={inviteOrgName}
          onJoined={() => window.location.reload()}
          onSwitchToLogin={() => {
            window.history.replaceState({}, '', window.location.pathname)
            window.location.reload()
          }}
        />
      )
    }
    return <Login />
  }

  // Companies are created by Platform Admins only. A signed-in person with no company
  // and no Platform Admin rights has nothing to open.
  if (org) return <SubscriberShell organization={org} />
  return isAdmin ? <Shell /> : <NoCompany />
}
