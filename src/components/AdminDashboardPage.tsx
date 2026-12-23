import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Database,
  ExternalLink,
  FileCheck2,
  FileText,
  Flag,
  LayoutDashboard,
  Megaphone,
  Scale,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { getAccessToken } from '../lib/supabaseClient';
import { formatSha256Short } from '../utils/fileHash';
import {
  detectDuplicateSubmission,
  INITIAL_AD_SETTINGS,
  INITIAL_COPYRIGHT_COMPLAINTS,
  INITIAL_SUBSCRIPTION_PLANS,
  VERIFICATION_CHECKLIST_ITEMS,
} from '../data/adminDemoData';
import { DEMO_PAPERS } from '../data/demoCatalog';
import {
  AdSettings,
  CopyrightComplaint,
  DemoSubmission,
  PageRoute,
  PaperReport,
  SubmissionReviewStatus,
  SubscriptionPlan,
} from '../types/paper';

type AdminTab =
  | 'overview'
  | 'submissions'
  | 'verify'
  | 'reports'
  | 'copyright'
  | 'ads'
  | 'subscriptions'
  | 'storage';

interface AdminDashboardPageProps {
  submissions: DemoSubmission[];
  reports: PaperReport[];
  onUpdateSubmissionStatus: (
    id: string,
    status: SubmissionReviewStatus,
    reviewNote: string,
    documentKind: DemoSubmission['documentKind']
  ) => void;
  onUpdateReportStatus: (id: string, status: NonNullable<PaperReport['status']>) => void;
  onNavigate: (route: PageRoute) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'submissions', label: 'Submissions', icon: FileText },
  { id: 'verify', label: 'Verify Paper', icon: FileCheck2 },
  { id: 'reports', label: 'Reported', icon: Flag },
  { id: 'copyright', label: 'Copyright', icon: Scale },
  { id: 'ads', label: 'Ads', icon: Megaphone },
  { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
  { id: 'storage', label: 'Storage Setup', icon: Database },
];

export function AdminDashboardPage({
  submissions,
  reports,
  onUpdateSubmissionStatus,
  onUpdateReportStatus,
  onNavigate,
}: AdminDashboardPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [submissionFilter, setSubmissionFilter] = useState<SubmissionReviewStatus | 'ALL'>('ALL');
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string>(
    submissions[0]?.id ?? ''
  );

  // Per-verification local state
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [documentKind, setDocumentKind] =
    useState<NonNullable<DemoSubmission['documentKind']>>('Previous-Year Paper');
  const [reviewNote, setReviewNote] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [rejectError, setRejectError] = useState('');
  const [reviewUrlMessage, setReviewUrlMessage] = useState<string | null>(null);
  const [reviewUrlLoading, setReviewUrlLoading] = useState(false);

  // Local DEMO copyright, ads & subscription settings
  const [complaints, setComplaints] = useState<CopyrightComplaint[]>(
    INITIAL_COPYRIGHT_COMPLAINTS
  );
  const [adSettings, setAdSettings] = useState<AdSettings>(INITIAL_AD_SETTINGS);
  const [plans, setPlans] = useState<SubscriptionPlan[]>(INITIAL_SUBSCRIPTION_PLANS);

  const selectedSubmission = useMemo(
    () =>
      submissions.find((s) => s.id === selectedSubmissionId) ??
      submissions.find((s) => s.status === 'PENDING') ??
      submissions[0] ??
      null,
    [submissions, selectedSubmissionId]
  );

  const counts = useMemo(() => {
    const pending = submissions.filter((s) => s.status === 'PENDING').length;
    const approved = submissions.filter((s) => s.status === 'APPROVED').length;
    const rejected = submissions.filter((s) => s.status === 'REJECTED').length;
    const openReports = reports.filter((r) => (r.status ?? 'Open') === 'Open').length;
    return {
      totalPapers: DEMO_PAPERS.length + approved,
      pending,
      approved,
      rejected,
      reported: openReports,
    };
  }, [submissions, reports]);

  const filteredSubmissions = useMemo(() => {
    if (submissionFilter === 'ALL') return submissions;
    return submissions.filter((s) => s.status === submissionFilter);
  }, [submissions, submissionFilter]);

  const duplicateResult = useMemo(() => {
    if (!selectedSubmission) return null;
    return detectDuplicateSubmission(selectedSubmission, DEMO_PAPERS, submissions);
  }, [selectedSubmission, submissions]);

  const checkedCount = VERIFICATION_CHECKLIST_ITEMS.filter(
    (item) => checkedItems[item.id]
  ).length;
  const allChecked = checkedCount === VERIFICATION_CHECKLIST_ITEMS.length;

  const openVerificationFor = (sub: DemoSubmission) => {
    setSelectedSubmissionId(sub.id);
    setCheckedItems({});
    setDocumentKind(sub.documentKind ?? 'Previous-Year Paper');
    setReviewNote(sub.reviewNote ?? '');
    setRejectError('');
    setActionFeedback(null);
    setReviewUrlMessage(null);
    setActiveTab('verify');
  };

  const handleRequestSignedReviewUrl = async () => {
    if (!selectedSubmission) return;
    setReviewUrlLoading(true);
    setReviewUrlMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        setReviewUrlMessage(
          'Signed review URLs require a live Supabase admin session. Configure Supabase env vars and sign in with an admin account first.'
        );
        return;
      }
      const res = await fetch(
        `/api/admin/submissions/${encodeURIComponent(selectedSubmission.id)}/review-url`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = (await res.json()) as {
        signedUrl?: string;
        expiresInSeconds?: number;
        error?: string;
      };
      if (!res.ok || !data.signedUrl) {
        setReviewUrlMessage(
          data.error ?? 'Could not issue a signed review URL for this submission.'
        );
        return;
      }
      setReviewUrlMessage(
        `Short-lived signed URL issued (valid for ${Math.round((data.expiresInSeconds ?? 300) / 60)} min). Open it only inside an authorized review session.`
      );
    } catch {
      setReviewUrlMessage(
        'Could not reach the storage API. Verify the server is running and Supabase is configured.'
      );
    } finally {
      setReviewUrlLoading(false);
    }
  };

  const handleApprove = () => {
    if (!selectedSubmission || !allChecked) return;
    onUpdateSubmissionStatus(
      selectedSubmission.id,
      'APPROVED',
      reviewNote.trim() || 'DEMO approval logged after 8-point checklist verification.',
      documentKind
    );
    setRejectError('');
    setActionFeedback(
      `DEMO status updated to APPROVED for ${selectedSubmission.referenceId} (temporary session state only).`
    );
  };

  const handleReject = () => {
    if (!selectedSubmission) return;
    if (reviewNote.trim().length < 5) {
      setRejectError('Please add a brief rejection reason (at least 5 characters).');
      return;
    }
    onUpdateSubmissionStatus(
      selectedSubmission.id,
      'REJECTED',
      reviewNote.trim(),
      documentKind
    );
    setRejectError('');
    setActionFeedback(
      `DEMO status updated to REJECTED for ${selectedSubmission.referenceId} (temporary session state only).`
    );
  };

  return (
    <div className="bg-[#F5F7FA]/60 py-8 md:py-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header & Security Honesty Banner */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B1F3A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to PAPERVAULT
            </button>
            <p className="mt-2 text-xs font-semibold text-[#0F766E]">
              DEMO Administrator Console · No Real Authentication Connected
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0B1F3A] sm:text-3xl">
              Admin Dashboard
            </h1>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-300/70 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 sm:text-sm">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            <strong className="font-semibold">DEMO preview only:</strong> No
            frontend-only password is used here because client-side passwords do
            not provide real security. In production, only authenticated and
            authorized administrators verified by a secure backend database may
            approve or publish papers. All changes below are temporary in this
            browser session.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar Navigation (scrollable strip on mobile) */}
          <aside className="lg:col-span-3">
            <nav
              aria-label="Admin dashboard sections"
              className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white lg:p-3"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const badge =
                  item.id === 'submissions' && counts.pending > 0
                    ? counts.pending
                    : item.id === 'reports' && counts.reported > 0
                      ? counts.reported
                      : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setActionFeedback(null);
                    }}
                    className={`flex min-h-[42px] shrink-0 items-center justify-between gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A] lg:bg-transparent'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </span>
                    {badge !== null && (
                      <span
                        className={`font-mono text-xs tabular-nums ${
                          isActive ? 'text-[#5EEAD4]' : 'text-[#0F766E]'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Panel */}
          <div className="space-y-6 lg:col-span-9">
            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <>
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Total Papers</p>
                    <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#0B1F3A]">
                      {counts.totalPapers}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Pending</p>
                    <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-amber-700">
                      {counts.pending}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Approved</p>
                    <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#0F766E]">
                      {counts.approved}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Rejected</p>
                    <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-red-700">
                      {counts.rejected}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Reported</p>
                    <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#0B1F3A]">
                      {counts.reported}
                    </p>
                  </div>
                </div>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                      Submissions Awaiting Review
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('submissions')}
                      className="text-xs font-medium text-[#0F766E] hover:text-[#0B1F3A]"
                    >
                      Manage all
                    </button>
                  </div>

                  <div className="mt-4 divide-y divide-slate-100">
                    {submissions
                      .filter((s) => s.status === 'PENDING')
                      .slice(0, 4)
                      .map((sub) => {
                        const dup = detectDuplicateSubmission(sub, DEMO_PAPERS, submissions);
                        return (
                          <div
                            key={sub.id}
                            className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="text-xs text-slate-500">
                                <span className="font-mono text-[#0B1F3A]">{sub.referenceId}</span>
                                <span className="mx-1.5 text-slate-300">·</span>
                                <span>{sub.boardOrUniversity}</span>
                                <span className="mx-1.5 text-slate-300">·</span>
                                <span className="tabular-nums">{sub.year}</span>
                              </p>
                              <p className="mt-0.5 text-sm font-medium text-[#0B1F3A]">
                                {sub.subject} ({sub.subjectCode})
                              </p>
                              <p
                                className={`mt-1 inline-flex items-center gap-1 text-xs font-medium ${
                                  dup.level === 'duplicate'
                                    ? 'text-red-700'
                                    : dup.level === 'similar'
                                      ? 'text-amber-700'
                                      : 'text-[#0F766E]'
                                }`}
                              >
                                {dup.level === 'duplicate' ? (
                                  <AlertTriangle className="h-3.5 w-3.5" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                {dup.label}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => openVerificationFor(sub)}
                              className="min-h-[40px] shrink-0 self-start rounded-xl bg-[#0B1F3A] px-4 text-xs font-medium text-white hover:bg-[#132C4E] sm:self-auto"
                            >
                              Verify Paper
                            </button>
                          </div>
                        );
                      })}
                    {counts.pending === 0 && (
                      <p className="py-4 text-sm text-slate-500">
                        All DEMO submissions in this session have been reviewed.
                      </p>
                    )}
                  </div>
                </section>
              </>
            )}

            {/* STUDENT SUBMISSION MANAGEMENT */}
            {activeTab === 'submissions' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                      Student Submission Management
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      DEMO session queue — includes submissions from Submit Paper.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setSubmissionFilter(status)}
                        className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                          submissionFilter === status
                            ? 'bg-[#0B1F3A] text-white'
                            : 'bg-[#F5F7FA] text-slate-600 hover:text-[#0B1F3A]'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs text-slate-500">
                      <tr>
                        <th className="pb-3 pr-4 font-medium">Reference / Subject</th>
                        <th className="pb-3 pr-4 font-medium">Board & Course</th>
                        <th className="pb-3 pr-4 font-medium">Duplicate Check</th>
                        <th className="pb-3 pr-4 font-medium">Status</th>
                        <th className="pb-3 text-right font-medium">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubmissions.map((sub) => {
                        const dup = detectDuplicateSubmission(sub, DEMO_PAPERS, submissions);
                        return (
                          <tr key={sub.id} className="align-top">
                            <td className="py-3.5 pr-4">
                              <p className="font-mono text-xs text-slate-500">
                                {sub.referenceId}
                              </p>
                              <p className="mt-0.5 font-medium text-[#0B1F3A]">
                                {sub.subject}
                              </p>
                              <p className="font-mono text-xs text-slate-500">
                                {sub.subjectCode}
                              </p>
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-slate-600">
                              <p className="font-medium text-[#0B1F3A]">{sub.boardOrUniversity}</p>
                              <p>{sub.course} · {sub.branch}</p>
                              <p className="tabular-nums">{sub.year} · {sub.regulation}</p>
                            </td>
                            <td className="py-3.5 pr-4 text-xs">
                              <span
                                className={`inline-flex items-center gap-1 font-medium ${
                                  dup.level === 'duplicate'
                                    ? 'text-red-700'
                                    : dup.level === 'similar'
                                      ? 'text-amber-700'
                                      : 'text-[#0F766E]'
                                }`}
                              >
                                {dup.level === 'duplicate' ? (
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                )}
                                {dup.label}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4 text-xs font-semibold">
                              {sub.status === 'PENDING' && (
                                <span className="inline-flex items-center gap-1 text-amber-700">
                                  <Clock className="h-3.5 w-3.5" /> PENDING
                                </span>
                              )}
                              {sub.status === 'APPROVED' && (
                                <span className="inline-flex items-center gap-1 text-[#0F766E]">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> APPROVED
                                </span>
                              )}
                              {sub.status === 'REJECTED' && (
                                <span className="inline-flex items-center gap-1 text-red-700">
                                  <XCircle className="h-3.5 w-3.5" /> REJECTED
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => openVerificationFor(sub)}
                                className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-[#0B1F3A] hover:border-[#0B1F3A]"
                              >
                                Review
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {filteredSubmissions.length === 0 && (
                    <p className="py-8 text-center text-sm text-slate-500">
                      No submissions match this status filter.
                    </p>
                  )}
                </div>
              </section>
            )}

            {/* DEDICATED PAPER VERIFICATION PAGE */}
            {activeTab === 'verify' && selectedSubmission && (
              <div className="space-y-6">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <div className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        <span className="font-mono text-[#0B1F3A]">
                          {selectedSubmission.referenceId}
                        </span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>Current Status: </span>
                        <strong
                          className={
                            selectedSubmission.status === 'APPROVED'
                              ? 'text-[#0F766E]'
                              : selectedSubmission.status === 'REJECTED'
                                ? 'text-red-700'
                                : 'text-amber-700'
                          }
                        >
                          {selectedSubmission.status}
                        </strong>
                      </p>
                      <h2 className="mt-1 font-display text-xl font-semibold text-[#0B1F3A]">
                        {selectedSubmission.subject} ({selectedSubmission.subjectCode})
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {selectedSubmission.boardOrUniversity} · {selectedSubmission.course}{' '}
                        {selectedSubmission.branch} · {selectedSubmission.semester} ·{' '}
                        {selectedSubmission.regulation} · {selectedSubmission.year} (
                        {selectedSubmission.examType})
                      </p>
                    </div>

                    <div className="shrink-0">
                      <label htmlFor="verify-picker" className="sr-only">
                        Select submission to verify
                      </label>
                      <select
                        id="verify-picker"
                        value={selectedSubmission.id}
                        onChange={(e) => {
                          const next = submissions.find((s) => s.id === e.target.value);
                          if (next) openVerificationFor(next);
                        }}
                        className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#0B1F3A]"
                      >
                        {submissions.map((sub) => (
                          <option key={sub.id} value={sub.id}>
                            {sub.referenceId} — {sub.subject} ({sub.status})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Duplicate Detection Status */}
                  {duplicateResult && (
                    <div
                      className={`mt-5 flex items-start gap-3 rounded-xl border p-4 text-xs sm:text-sm ${
                        duplicateResult.level === 'duplicate'
                          ? 'border-red-200 bg-red-50/70 text-red-900'
                          : duplicateResult.level === 'similar'
                            ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                            : 'border-[#0D9488]/30 bg-[#F0FDFA]/70 text-[#0B1F3A]'
                      }`}
                    >
                      {duplicateResult.level === 'duplicate' ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                      ) : duplicateResult.level === 'similar' ? (
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                      )}
                      <div>
                        <p className="font-semibold">
                          Duplicate Detection: {duplicateResult.label}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed opacity-90">
                          {duplicateResult.detail}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Source Information */}
                  <dl className="mt-5 grid grid-cols-1 gap-4 rounded-xl bg-[#F5F7FA] p-4 text-xs sm:grid-cols-2 sm:text-sm">
                    <div>
                      <dt className="text-slate-500">Submitted File (DEMO reference)</dt>
                      <dd className="mt-1 font-medium text-[#0B1F3A]">
                        {selectedSubmission.fileName} (
                        {formatBytes(selectedSubmission.fileSizeBytes)})
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Contributor</dt>
                      <dd className="mt-1 font-medium text-[#0B1F3A]">
                        {selectedSubmission.studentName || 'Anonymous'} ·{' '}
                        {selectedSubmission.email}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-slate-500">Original Source Information</dt>
                      <dd className="mt-1 flex flex-wrap items-center gap-2 font-medium text-[#0B1F3A]">
                        <span className="break-all">{selectedSubmission.sourceUrl}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Permission Declaration</dt>
                      <dd className="mt-1 inline-flex items-center gap-1 font-medium text-[#0F766E]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed by submitter
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Classification</dt>
                      <dd className="mt-1">
                        <select
                          aria-label="Classify document type"
                          value={documentKind}
                          onChange={(e) =>
                            setDocumentKind(
                              e.target.value as NonNullable<DemoSubmission['documentKind']>
                            )
                          }
                          className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A]"
                        >
                          <option value="Previous-Year Paper">Previous-Year Paper</option>
                          <option value="Model Paper">Model Paper</option>
                          <option value="Question Bank">Question Bank</option>
                        </select>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">SHA-256 Fingerprint</dt>
                      <dd className="mt-1 font-mono text-xs text-[#0B1F3A]">
                        {selectedSubmission.sha256
                          ? formatSha256Short(selectedSubmission.sha256)
                          : 'Computed on real server upload'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Storage Bucket Separation</dt>
                      <dd className="mt-1 font-mono text-xs text-[#0B1F3A]">
                        {selectedSubmission.status === 'APPROVED'
                          ? 'papervault-approved'
                          : 'papervault-pending (private)'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2 flex flex-col gap-2 border-t border-slate-200/80 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-xs text-slate-600">
                        Private pending PDFs are reviewed only via short-lived signed URLs (5 min TTL).
                      </span>
                      <button
                        type="button"
                        onClick={handleRequestSignedReviewUrl}
                        disabled={reviewUrlLoading}
                        className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-60"
                      >
                        {reviewUrlLoading ? 'Requesting…' : 'Request Signed Review URL'}
                      </button>
                    </div>
                    {reviewUrlMessage && (
                      <p className="sm:col-span-2 text-xs text-slate-700" role="status">
                        {reviewUrlMessage}
                      </p>
                    )}
                  </dl>

                  {/* 8-Point Verification Checklist */}
                  <div className="mt-6">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
                        Verification Checklist
                      </h3>
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {checkedCount} / {VERIFICATION_CHECKLIST_ITEMS.length} checked
                      </span>
                    </div>

                    <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {VERIFICATION_CHECKLIST_ITEMS.map((item, idx) => (
                        <label
                          key={item.id}
                          className="flex cursor-pointer items-start gap-3 px-4 py-3 text-sm text-slate-700 transition-colors hover:bg-[#F5F7FA]/70"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(checkedItems[item.id])}
                            onChange={(e) =>
                              setCheckedItems((prev) => ({
                                ...prev,
                                [item.id]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-[#0B1F3A] focus:ring-[#0D9488]"
                          />
                          <span>
                            <span className="font-mono text-xs text-slate-400 mr-1.5">
                              {idx + 1}.
                            </span>
                            {item.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Review Notes & Approve / Reject Actions */}
                  <div className="mt-6 space-y-4">
                    <div>
                      <label htmlFor="admin-note" className="block text-xs font-medium text-[#0B1F3A]">
                        Review Note (required when rejecting)
                      </label>
                      <textarea
                        id="admin-note"
                        rows={2}
                        value={reviewNote}
                        onChange={(e) => {
                          setReviewNote(e.target.value);
                          if (rejectError) setRejectError('');
                        }}
                        placeholder="Add verification notes or a reason for rejection..."
                        className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none"
                      />
                      {rejectError && (
                        <p className="mt-1 text-xs font-medium text-red-700" role="alert">
                          {rejectError}
                        </p>
                      )}
                    </div>

                    {actionFeedback && (
                      <p className="flex items-center gap-2 text-xs font-medium text-[#0F766E]" role="status">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        {actionFeedback}
                      </p>
                    )}

                    <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-slate-500">
                        Approve requires all 8 checklist items (DEMO action only).
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={handleReject}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={!allChecked}
                          onClick={handleApprove}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3A] px-5 text-sm font-medium text-white transition-colors hover:bg-[#132C4E] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve Paper (DEMO)
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {/* REPORTED PAPERS */}
            {activeTab === 'reports' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                  Reported Papers
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Combines local reports filed from Paper Details with DEMO sample entries.
                </p>

                <div className="mt-5 divide-y divide-slate-100">
                  {reports.map((report) => {
                    const currentStatus = report.status ?? 'Open';
                    return (
                      <div
                        key={report.id}
                        className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500">
                            <span className="font-mono font-medium text-[#0B1F3A]">
                              {report.paperCode}
                            </span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{report.createdAt}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span
                              className={`font-semibold ${
                                currentStatus === 'Open'
                                  ? 'text-amber-700'
                                  : currentStatus === 'Resolved'
                                    ? 'text-[#0F766E]'
                                    : 'text-slate-500'
                              }`}
                            >
                              {currentStatus}
                            </span>
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#0B1F3A]">
                            {report.reason}
                          </p>
                          {report.details && (
                            <p className="mt-1 text-xs text-slate-600">{report.details}</p>
                          )}
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateReportStatus(report.id, 'Resolved')}
                            className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-[#0F766E] hover:bg-teal-50"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateReportStatus(report.id, 'Dismissed')}
                            className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {reports.length === 0 && (
                    <p className="py-6 text-sm text-slate-500">No reported papers right now.</p>
                  )}
                </div>
              </section>
            )}

            {/* COPYRIGHT COMPLAINT MANAGEMENT */}
            {activeTab === 'copyright' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                  Copyright Complaint Management
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  DEMO workflow for tracking takedown notices and source authorization reviews.
                </p>

                <div className="mt-5 divide-y divide-slate-100">
                  {complaints.map((complaint) => (
                    <div key={complaint.id} className="py-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <p className="text-xs text-slate-500">
                            <span className="font-mono text-[#0B1F3A]">{complaint.referenceId}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span className="font-mono">{complaint.paperCode}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span>{complaint.submittedAt}</span>
                          </p>
                          <p className="mt-1 text-sm font-medium text-[#0B1F3A]">
                            {complaint.claimantName} — {complaint.organization}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">{complaint.reason}</p>
                        </div>

                        <select
                          aria-label={`Update status for ${complaint.referenceId}`}
                          value={complaint.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as CopyrightComplaint['status'];
                            setComplaints((prev) =>
                              prev.map((c) =>
                                c.id === complaint.id ? { ...c, status: nextStatus } : c
                              )
                            );
                          }}
                          className="h-9 shrink-0 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-[#0B1F3A]"
                        >
                          <option value="Open">Open</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Takedown Logged">Takedown Logged</option>
                          <option value="Resolved">Resolved</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* ADVERTISEMENT SETTINGS */}
            {activeTab === 'ads' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                  Advertisement Settings (DEMO)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  UI configuration preview only. No live ad network or paid service is activated.
                </p>

                <div className="mt-5 divide-y divide-slate-100">
                  {(
                    [
                      ['globalAdsEnabled', 'Enable platform advertisements', 'Master switch across all public pages.'],
                      ['browseBannerEnabled', 'Browse results banner slot', 'Non-intrusive single banner below search results.'],
                      ['detailsSidebarEnabled', 'Paper details sidebar slot', 'Quiet secondary slot beside paper metadata.'],
                      ['homeSponsorEnabled', 'Homepage sponsor line', 'Text-only institutional sponsor acknowledgement.'],
                      ['adFreeForSubscribers', 'Ad-free experience for subscribers', 'Hide ad slots when an active subscription exists.'],
                    ] as const
                  ).map(([key, label, desc]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center justify-between gap-4 py-3.5"
                    >
                      <div>
                        <p className="text-sm font-medium text-[#0B1F3A]">{label}</p>
                        <p className="text-xs text-slate-500">{desc}</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={adSettings[key]}
                        onChange={(e) =>
                          setAdSettings((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="h-4 w-4 shrink-0 rounded border-slate-300 text-[#0B1F3A] focus:ring-[#0D9488]"
                      />
                    </label>
                  ))}

                  <div className="flex items-center justify-between gap-4 py-3.5">
                    <div>
                      <p className="text-sm font-medium text-[#0B1F3A]">Max ads per page</p>
                      <p className="text-xs text-slate-500">Keep pages focused and clutter-free.</p>
                    </div>
                    <select
                      value={adSettings.maxAdsPerPage}
                      onChange={(e) =>
                        setAdSettings((prev) => ({
                          ...prev,
                          maxAdsPerPage: Number(e.target.value),
                        }))
                      }
                      className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs tabular-nums text-[#0B1F3A]"
                    >
                      <option value={1}>1</option>
                      <option value={2}>2</option>
                      <option value={3}>3</option>
                    </select>
                  </div>
                </div>
              </section>
            )}

            {/* SUBSCRIPTION MANAGEMENT */}
            {activeTab === 'subscriptions' && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                  Subscription Management (DEMO)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Placeholder tier definitions only. No billing or payment gateway is connected.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {plans.map((plan) => (
                    <div
                      key={plan.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-[#F5F7FA]/50 p-4"
                    >
                      <div>
                        <p className="text-xs font-medium text-[#0F766E]">
                          {plan.isActive ? 'Active (DEMO)' : 'Paused (DEMO)'}
                        </p>
                        <h3 className="mt-1 font-display text-base font-semibold text-[#0B1F3A]">
                          {plan.name}
                        </h3>
                        <p className="mt-1 font-display text-lg font-bold tabular-nums text-[#0B1F3A]">
                          {plan.priceLabel}
                          <span className="ml-1 text-xs font-normal text-slate-500">
                            / {plan.billingCycle}
                          </span>
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {plan.featuresSummary}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs">
                        <span className="tabular-nums text-slate-500">
                          {plan.demoSubscribers} subscribers
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPlans((prev) =>
                              prev.map((p) =>
                                p.id === plan.id ? { ...p, isActive: !p.isActive } : p
                              )
                            )
                          }
                          className="font-medium text-[#0B1F3A] hover:text-[#0F766E]"
                        >
                          {plan.isActive ? 'Pause' : 'Enable'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* SUPABASE STORAGE SETUP GUIDE */}
            {activeTab === 'storage' && (
              <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
                    Supabase Storage & Backend Setup
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    SQL migrations, Row Level Security policies, and secure server-side
                    PDF upload routes are prepared in this repository. They are{' '}
                    <strong>not connected</strong> until you run the migrations and set
                    your server secrets.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-[#F5F7FA]/60 p-4">
                    <p className="font-mono text-xs font-semibold text-[#0B1F3A]">
                      papervault-pending (Private)
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Holds unverified student PDFs (max 15 MB, magic-byte checked,
                      random UUID filename). Readable only by DB-verified admins via
                      short-lived signed URLs (5 min TTL).
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-[#F5F7FA]/60 p-4">
                    <p className="font-mono text-xs font-semibold text-[#0F766E]">
                      papervault-approved (Separate)
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      Receives files only after an admin completes the 8-point checklist
                      and confirms publishing permission. Public preview/download URLs
                      are signed (15 min TTL) and checked server-side.
                    </p>
                  </div>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  <h3 className="font-display text-sm font-semibold text-[#0B1F3A]">
                    Required Setup Steps
                  </h3>
                  <ol className="list-decimal space-y-1.5 pl-5">
                    <li>
                      Run <span className="font-mono text-xs">supabase/migrations/0001_initial_schema.sql</span> and{' '}
                      <span className="font-mono text-xs">0002_storage_buckets_and_policies.sql</span> in Supabase SQL Editor.
                    </li>
                    <li>
                      Enable Email authentication in Supabase and promote your first admin row in{' '}
                      <span className="font-mono text-xs">public.profiles</span> via SQL.
                    </li>
                    <li>
                      Configure server-only environment variables (<span className="font-mono text-xs">SUPABASE_URL</span>,{' '}
                      <span className="font-mono text-xs">SUPABASE_ANON_KEY</span>,{' '}
                      <span className="font-mono text-xs">SUPABASE_SERVICE_ROLE_KEY</span>) — never expose the service-role key in frontend code.
                    </li>
                    <li>
                      Optional: add <span className="font-mono text-xs">VITE_SUPABASE_URL</span> and{' '}
                      <span className="font-mono text-xs">VITE_SUPABASE_ANON_KEY</span> for browser email sign-in sessions.
                    </li>
                  </ol>
                </div>

                <div className="rounded-xl border border-slate-200 bg-[#F5F7FA]/50 p-4 text-xs leading-relaxed text-slate-600">
                  <p className="font-semibold text-[#0B1F3A]">Supabase Free-Tier Limits</p>
                  <p className="mt-1">
                    500 MB database · 1 GB total file storage · 5 GB/month egress · 50 MB max single file (capped at 15 MB here) ·
                    50,000 MAU · projects pause after 7 days of inactivity.
                  </p>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
