import { useEffect, useState } from 'react'
import { generateAuditPdf } from '../utils/pdfExport'
import { getStandardInfo } from '../data/standards'
import { signAudit, loadAuditSignoffs, getSavedSignature, saveSignatureForReuse } from '../lib/signatureRepo'
import SignaturePad from './SignaturePad.jsx'
import { friendlyError } from '../lib/friendlyError'

function conclusionOptions(policyName) {
  return [
    {
      key: 'suitable_effective',
      title: 'System is suitable, adequate and effective',
      desc: `No major NCs; minor NCs (if any) do not undermine the system's ability to meet ${policyName} policy and objectives.`,
    },
    {
      key: 'adequate_not_effective',
      title: 'System is adequate but not fully effective',
      desc: 'Design meets the standard\u2019s intent, but implementation gaps limit effectiveness — minor NCs present, follow-up required.',
    },
    {
      key: 'not_suitable',
      title: 'System is not suitable / not adequate',
      desc: 'One or more Major NCs indicate the system cannot currently ensure conformity — recommend re-audit after corrective action.',
    },
  ]
}

export default function ReportSignoff({ audit, setAudit, checklist, scope, clauses, reportBrandName }) {
  const CONCLUSIONS = conclusionOptions(getStandardInfo(audit.standard).system.replace(' Management System', '').toLowerCase())
  const [reviewState, setReviewState] = useState({ loading: false, issues: null, rawFallback: null, error: null })
  const [signoffs, setSignoffs] = useState({ lead_auditor: null, auditee_rep: null })
  const [savedSignature, setSavedSignature] = useState(null)
  const [signError, setSignError] = useState('')

  useEffect(() => {
    if (audit.id) loadAuditSignoffs(audit.id).then(setSignoffs).catch(() => {})
    getSavedSignature().then(setSavedSignature).catch(() => {})
  }, [audit.id])

  const buildContentSnapshot = () => ({
    conclusion: audit.conclusion,
    scope_text: audit.scope_text,
    checklistStatuses: Object.fromEntries(
      Object.entries(checklist).map(([code, c]) => [code, { status: c.status, evidenceText: c.evidenceText }])
    ),
  })

  const handleSign = async (role, name, sigData) => {
    setSignError('')
    if (!audit.id) {
      setSignError('Save the audit at least once before signing.')
      return
    }
    try {
      await signAudit(audit.id, role, {
        signatureImage: sigData.signatureImage,
        signatoryName: sigData.signatoryName || name,
        consentAccepted: sigData.consentAccepted,
        userAgent: sigData.userAgent,
        contentSnapshot: buildContentSnapshot(),
      })
      const fresh = await loadAuditSignoffs(audit.id)
      setSignoffs(fresh)
    } catch (err) {
      setSignError(friendlyError(err))
    }
  }

  const runReview = async () => {
    setReviewState({ loading: true, issues: null, rawFallback: null, error: null })
    const findings = clauses
      .filter((c) => scope?.[c.clause_code]?.inScope !== false)
      .map((c) => ({ clauseCode: c.clause_code, title: c.title, ...checklist[c.clause_code] }))
      .filter((f) => f.status && f.status !== 'conform' && f.status !== 'na')
      .map((f) => ({
        clauseCode: f.clauseCode,
        title: f.title,
        status: f.status,
        evidenceText: f.evidenceText,
        evidenceAvailable: f.evidenceAvailable,
        followUp: f.followUp,
      }))

    try {
      const res = await fetch('/api/ai-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          standard: audit.standard,
          auditType: audit.audit_type,
          conclusion: CONCLUSIONS.find((c) => c.key === audit.conclusion)?.title || audit.conclusion,
          discontinued: audit.discontinued,
          discontinuationComment: audit.discontinuation_comment,
          findings,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Review request failed')
      setReviewState({ loading: false, issues: data.issues || [], rawFallback: data.rawFallback || null, error: null })
    } catch (err) {
      setReviewState({ loading: false, issues: null, rawFallback: null, error: err.message })
    }
  }

  return (
    <div>
      <h2 className="font-display text-[17px] font-semibold text-navy mb-1">
        Audit Conclusion & Sign-off
      </h2>
      <div className="text-[12.5px] text-inksoft mb-5">
        Based on {audit.standard} — is the management system suitable, adequate and effective?
      </div>

      <div className="bg-white border border-line rounded-md p-6 mb-5">
        <div className="flex flex-col gap-2.5">
          {CONCLUSIONS.map((c) => (
            <label
              key={c.key}
              className={`flex items-start gap-2.5 p-3.5 border-[1.5px] rounded-md cursor-pointer ${
                audit.conclusion === c.key ? 'border-navy bg-[#F2F4F8]' : 'border-line'
              }`}
            >
              <input
                type="radio"
                name="conclusion"
                className="mt-0.5"
                checked={audit.conclusion === c.key}
                onChange={() => setAudit({ ...audit, conclusion: c.key })}
              />
              <div>
                <div className="font-semibold text-[13.5px]">{c.title}</div>
                <div className="text-xs text-inksoft mt-0.5">{c.desc}</div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {audit.discontinued && (
        <div className="bg-white border border-major rounded-md p-6 mb-5">
          <h3 className="font-display text-[15px] font-semibold text-major mb-1">
            Audit Discontinued
          </h3>
          <div className="text-[13px]">{audit.discontinuation_comment || 'No reason recorded.'}</div>
        </div>
      )}

      <div className="bg-white border border-line rounded-md p-6 mb-5">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-2 mb-2">
          <h3 className="font-display text-[15px] font-semibold text-navy">AI Report Review</h3>
          <button
            onClick={runReview}
            disabled={reviewState.loading}
            className="text-xs px-3 py-1.5 border border-gold text-gold rounded hover:bg-goldsoft disabled:opacity-40"
          >
            {reviewState.loading ? '🔍 Reviewing…' : '🔍 Review Report'}
          </button>
        </div>
        <div className="text-[12px] text-inksoft mb-2">
          Checks nonconformities for missing evidence, vague language, and contradictions with your conclusion —
          before you mark this report final. This is a helper check, not a substitute for your own judgment.
        </div>

        {reviewState.error && (
          <div className="text-[12.5px] text-major bg-majorbg border border-major rounded p-3 mt-2">
            {reviewState.error}
          </div>
        )}
        {reviewState.issues && reviewState.issues.length === 0 && (
          <div className="text-[12.5px] text-conform bg-conformbg border border-conform rounded p-3 mt-2">
            No issues found — findings look consistent and adequately evidenced.
          </div>
        )}
        {reviewState.issues && reviewState.issues.length > 0 && (
          <div className="flex flex-col gap-2 mt-2">
            {reviewState.issues.map((issue, i) => (
              <div
                key={i}
                className={`text-[12.5px] rounded p-3 border ${
                  issue.severity === 'high'
                    ? 'bg-majorbg border-major text-major'
                    : issue.severity === 'medium'
                    ? 'bg-minorbg border-minor text-minor'
                    : 'bg-ofibg border-ofi text-ofi'
                }`}
              >
                {issue.clause && <span className="font-mono font-semibold mr-1.5">{issue.clause}</span>}
                {issue.message}
              </div>
            ))}
          </div>
        )}
        {reviewState.rawFallback && (
          <div className="text-[12px] text-inksoft bg-paper border border-line rounded p-3 mt-2 whitespace-pre-wrap">
            {reviewState.rawFallback}
          </div>
        )}
      </div>

      <div className="bg-white border border-line rounded-md p-6 mb-5">
        <h3 className="font-display text-[15px] font-semibold text-navy mb-4">Sign-off</h3>
        {signError && <div className="text-xs text-major bg-majorbg border border-major rounded p-2 mb-3">{signError}</div>}
        {!audit.id && (
          <div className="text-xs text-minor bg-minorbg border border-minor rounded p-2 mb-3">
            Save the audit at least once before signing.
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SignoffBlock
            label={`Lead Auditor — ${audit.lead_auditor || '(not set)'}`}
            signoff={signoffs.lead_auditor}
            signatoryName={audit.lead_auditor}
            savedSignature={savedSignature}
            onSign={(sigData) => handleSign('lead_auditor', audit.lead_auditor || 'Lead Auditor', sigData)}
            onSaveForReuse={(img, name) => { saveSignatureForReuse(img, name); setSavedSignature({ signature_image: img, full_name: name }) }}
          />
          <SignoffBlock
            label={`Auditee Representative — ${audit.process_owner || '(not set)'}`}
            signoff={signoffs.auditee_rep}
            signatoryName={audit.process_owner}
            savedSignature={savedSignature}
            onSign={(sigData) => handleSign('auditee_rep', audit.process_owner || 'Auditee Representative', sigData)}
          />
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <button
          onClick={async () => await generateAuditPdf({ audit, signoffs, checklist, scope, clauses, reportBrandName })}
          className="bg-navy text-white px-5.5 py-2.5 rounded font-medium text-[13.5px] w-full md:w-auto"
        >
          Export Draft PDF
        </button>
        <button
          onClick={() => alert('Phase 2: generates a matching .docx for editing.')}
          className="bg-white text-navy border-[1.5px] border-navy px-5 py-2.5 rounded font-medium text-[13.5px] w-full md:w-auto"
        >
          Export Word (.docx)
        </button>
        <button
          onClick={() => setAudit({ ...audit, status: 'final' })}
          className="bg-white text-navy border-[1.5px] border-navy px-5 py-2.5 rounded font-medium text-[13.5px] w-full md:w-auto"
        >
          Mark as Final
        </button>
      </div>
      <div className="text-[11px] text-[#A39F92] italic mt-1.5">
        Closing-meeting PPT generation and the in-app help chatbot arrive later in Phase 3.
      </div>
    </div>
  )
}

function SignoffBlock({ label, signoff, signatoryName, savedSignature, onSign, onSaveForReuse }) {
  const [signing, setSigning] = useState(false)

  if (signoff) {
    return (
      <div>
        <label className="block text-[11.5px] font-semibold text-navy2 mb-1.5 uppercase tracking-wide">{label}</label>
        <div className="border-[1.5px] border-solid border-conform bg-white rounded-md p-3">
          {signoff.signature_image && (
            <img src={signoff.signature_image} alt="Signature" className="h-14 object-contain mb-1" />
          )}
          <div className="text-xs text-navy font-medium">{signoff.signatory_name}</div>
          <div className="text-[10.5px] text-inksoft">
            Signed {new Date(signoff.signed_at).toLocaleString()} • Consent recorded • Hash: {signoff.content_hash?.slice(0, 12)}…
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <label className="block text-[11.5px] font-semibold text-navy2 mb-1.5 uppercase tracking-wide">{label}</label>
      {signing ? (
        <SignaturePad
          signatoryName={signatoryName}
          savedSignature={savedSignature}
          onSaveForReuse={onSaveForReuse}
          onSign={(sigData) => { onSign(sigData); setSigning(false) }}
        />
      ) : (
        <div
          onClick={() => setSigning(true)}
          className="border-[1.5px] border-dashed border-line rounded-md h-[90px] flex items-center justify-center cursor-pointer bg-[#FCFBF8] text-inksoft text-xs italic font-display"
        >
          Click to sign
        </div>
      )}
    </div>
  )
}
