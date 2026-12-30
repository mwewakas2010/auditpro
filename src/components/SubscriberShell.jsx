import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { getAccessState } from '../lib/orgRepo'
import { AUDIT_TABS } from './AuditEditor.jsx'
import AuditList from './AuditList.jsx'
import AuditEditor from './AuditEditor.jsx'
import FLRAList from './FLRAList.jsx'
import FLRAEditor from './FLRAEditor.jsx'
import Billing from './Billing.jsx'
import InviteTeamMember from './InviteTeamMember.jsx'
import TeamManagement from './TeamManagement.jsx'
import Departments from './Departments.jsx'
import OrganizationDashboard from './OrganizationDashboard.jsx'
import {
  ClipboardList,
  ClipboardCheck,
  FileText,
  ListChecks,
  Search,
  FileCheck2,
  ArrowLeft,
  LogOut,
  CreditCard,
  Users,
  Building2,
  LayoutDashboard,
} from 'lucide-react'

const APP_NAV = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'audits', label: 'My Audits', icon: ClipboardList },
  { key: 'flras', label: 'FLRAs', icon: ClipboardCheck },
  { key: 'billing', label: 'Billing & Plans', icon: CreditCard },
]

function AccessBanner({ accessState }) {
  if (accessState.access === 'read_only') {
    const d = accessState.readOnlyDaysLeft
    return (
      <div className="bg-majorbg text-major text-xs px-4 py-2.5 border-b border-major/30">
        <strong>Your trial has ended.</strong> This account is read-only for {d} more day{d === 1 ? '' : 's'}: you can view and
        export, but saving new or changed records is disabled. Contact SentinelPro to continue.
      </div>
    )
  }
  if (accessState.access === 'full' && accessState.trialDaysLeft !== undefined && accessState.trialDaysLeft <= 7) {
    const d = accessState.trialDaysLeft
    return (
      <div className="bg-minorbg text-minor text-xs px-4 py-2.5 border-b border-minor/30">
        <strong>Your trial ends {d === 0 ? 'today' : `in ${d} day${d === 1 ? '' : 's'}`}.</strong> After that the account becomes
        read-only for 7 days, then locked. Contact SentinelPro to continue without interruption.
      </div>
    )
  }
  return null
}

const AUDIT_TAB_MOBILE = {
  setup: { label: 'Setup', icon: FileText },
  checklist: { label: 'Checklist', icon: ListChecks },
  findings: { label: 'Findings', icon: Search },
  report: { label: 'Sign-off', icon: FileCheck2 },
}

export default function SubscriberShell({ organization }) {
  const [section, setSection] = useState('dashboard') // 'dashboard' | 'audits' | 'editor' | 'flras' | 'flra-editor' | 'billing' | 'team'
  const [auditId, setAuditId] = useState(null)
  const [auditTab, setAuditTab] = useState('setup')
  const [editorKey, setEditorKey] = useState(0)

  const [flraId, setFlraId] = useState(null)
  const [flraEditorKey, setFlraEditorKey] = useState(0)

  const accessState = getAccessState(organization)
  const effectiveSection = accessState.access === 'restricted' ? 'billing' : section
  const canEditDepts = organization.role === 'admin' || organization.role === 'manager'
  const navItems = [
    ...APP_NAV,
    ...(canEditDepts ? [{ key: 'departments', label: 'Departments', icon: Building2 }] : []),
    ...(organization.role === 'admin' ? [{ key: 'team', label: 'Team', icon: Users }] : []),
  ]

  const goToSection = (key) => {
    setSection(key)
    setAuditId(null)
    setFlraId(null)
  }

  const openAudit = (id) => {
    setAuditId(id)
    setAuditTab('setup')
    setEditorKey((k) => k + 1)
    setSection('editor')
  }
  const newAudit = () => openAudit(null)

  const openFLRA = (id) => {
    setFlraId(id)
    setFlraEditorKey((k) => k + 1)
    setSection('flra-editor')
  }
  const newFLRA = () => openFLRA(null)

  return (
    <div className="flex flex-col md:flex-row h-screen overflow-hidden">
      {/* Mobile top bar */}
      <div className="md:hidden bg-navy text-white px-4 py-3 flex items-center justify-between flex-shrink-0">
        {effectiveSection === 'editor' ? (
          <>
            <button onClick={() => goToSection('audits')} className="flex items-center gap-1.5 text-sm">
              <ArrowLeft size={18} /> My Audits
            </button>
            <div className="text-xs font-mono text-[#9FB0C9]">{AUDIT_TAB_MOBILE[auditTab]?.label}</div>
          </>
        ) : effectiveSection === 'flra-editor' ? (
          <>
            <button onClick={() => goToSection('flras')} className="flex items-center gap-1.5 text-sm">
              <ArrowLeft size={18} /> FLRAs
            </button>
            <div className="text-xs font-mono text-[#9FB0C9]">FLRA</div>
          </>
        ) : (
          <>
            <div className="font-display font-bold text-lg">AuditPro</div>
            <button onClick={() => supabase.auth.signOut()} aria-label="Sign out">
              <LogOut size={18} />
            </button>
          </>
        )}
      </div>
      {accessState.access === 'full' && (accessState.trialDaysLeft !== undefined || accessState.graceDaysLeft !== undefined) && (
        <div className="md:hidden bg-minorbg text-minor text-[11px] px-4 py-1.5 text-center flex-shrink-0">
          {accessState.trialDaysLeft !== undefined
            ? `Trial: ${accessState.trialDaysLeft} day(s) left`
            : `Payment failed — ${accessState.graceDaysLeft} day(s) to fix`}
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden md:flex w-[230px] flex-shrink-0 bg-navy text-slate-100 flex-col">
        <div className="px-[22px] pt-[26px] pb-[18px] border-b border-white/10">
          <div className="font-display font-bold text-2xl text-white">AuditPro</div>
          <div className="font-mono text-[10.5px] text-[#9FB0C9] mt-1 uppercase tracking-wide truncate">
            {organization.name}
          </div>
        </div>

        {accessState.access === 'full' && (accessState.trialDaysLeft !== undefined || accessState.graceDaysLeft !== undefined) && (
          <div className="px-[22px] py-2 bg-white/5 text-[11px] text-[#E8D08A] border-b border-white/10">
            {accessState.trialDaysLeft !== undefined
              ? `Trial: ${accessState.trialDaysLeft} day${accessState.trialDaysLeft === 1 ? '' : 's'} left`
              : `Payment failed — ${accessState.graceDaysLeft} day${accessState.graceDaysLeft === 1 ? '' : 's'} to fix`}
          </div>
        )}

        <div className="py-3.5">
          {navItems.map((item) => (
            <div
              key={item.key}
              onClick={() => goToSection(item.key)}
              className={`px-[22px] py-[13px] text-sm cursor-pointer border-l-[3px] transition-colors flex items-center gap-2 ${
                effectiveSection === item.key || (item.key === 'flras' && effectiveSection === 'flra-editor')
                  ? 'bg-white/10 border-gold text-white'
                  : 'border-transparent text-[#C7CEDA] hover:bg-white/5'
              }`}
            >
              <item.icon size={15} /> {item.label}
            </div>
          ))}
        </div>

        {effectiveSection === 'editor' && (
          <>
            <div className="px-[22px] pt-3 pb-1.5 text-[10px] uppercase tracking-wide text-[#7E8CA3] border-t border-white/10">
              Current Audit
            </div>
            <div className="pb-3.5">
              {AUDIT_TABS.map((tab) => (
                <div
                  key={tab.key}
                  onClick={() => setAuditTab(tab.key)}
                  className={`px-[22px] py-[13px] text-sm cursor-pointer border-l-[3px] flex items-center gap-2.5 transition-colors ${
                    auditTab === tab.key
                      ? 'bg-white/10 border-gold text-white'
                      : 'border-transparent text-[#C7CEDA] hover:bg-white/5'
                  }`}
                >
                  <span className="font-mono text-[11px] text-[#7E8CA3]">{tab.num}</span> {tab.label}
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex-1" />

        <div className="px-[22px] py-4 border-t border-white/10">
          {organization.role === 'admin' && <InviteTeamMember organizationId={organization.id} />}
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-[12px] text-[#C7CEDA] hover:text-white mb-2 block"
          >
            Sign out
          </button>
          <div className="text-[11.5px] text-[#8493A8]">AuditPro</div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0 overflow-y-auto pb-16 md:pb-0">
        <AccessBanner accessState={accessState} />
        {effectiveSection === 'dashboard' && (
          <OrganizationDashboard organizationId={organization.id} organizationName={organization.name} onBack={null} />
        )}
        {effectiveSection === 'audits' && <AuditList onOpen={openAudit} onNew={newAudit} />}
        {effectiveSection === 'flras' && <FLRAList onOpen={openFLRA} onNew={newFLRA} />}
        {effectiveSection === 'billing' && <Billing organization={organization} accessState={accessState} />}
        {effectiveSection === 'team' && organization.role === 'admin' && <TeamManagement organizationId={organization.id} />}
        {effectiveSection === 'departments' && canEditDepts && <Departments organizationId={organization.id} />}
        {effectiveSection === 'editor' && (
          <AuditEditor
            key={editorKey}
            auditId={auditId}
            activeTab={auditTab}
            onExit={() => goToSection('audits')}
            onAuditSaved={setAuditId}
            mode="subscriber"
            organizationId={organization.id}
            reportBrandName={organization.name}
          />
        )}
        {effectiveSection === 'flra-editor' && (
          <FLRAEditor key={flraEditorKey} flraId={flraId} organizationId={organization.id} onExit={() => goToSection('flras')} />
        )}
      </div>

      {/* Mobile bottom tab bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-navy border-t border-white/10 flex">
        {effectiveSection === 'editor'
          ? AUDIT_TABS.map((tab) => {
              const meta = AUDIT_TAB_MOBILE[tab.key]
              const Icon = meta.icon
              const active = auditTab === tab.key
              return (
                <button
                  key={tab.key}
                  onClick={() => setAuditTab(tab.key)}
                  className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[10px] ${
                    active ? 'text-gold' : 'text-[#8493A8]'
                  }`}
                >
                  <Icon size={20} />
                  {meta.label}
                </button>
              )
            })
          : navItems.map((item) => {
              const Icon = item.icon
              const active = effectiveSection === item.key || (item.key === 'flras' && effectiveSection === 'flra-editor')
              return (
                <button
                  key={item.key}
                  onClick={() => goToSection(item.key)}
                  className={`flex-1 flex flex-col items-center gap-0.5 py-2.5 text-[10px] ${
                    active ? 'text-gold' : 'text-[#8493A8]'
                  }`}
                >
                  <Icon size={20} />
                  {item.label === 'Billing & Plans' ? 'Billing' : item.label}
                </button>
              )
            })}
      </div>
    </div>
  )
}
