import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Flag,
  Lock,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { getCategoryById } from '../data/demoCatalog';
import {
  CategoryId,
  PageRoute,
  PaperRecord,
  PaperReport,
  VerificationStatus,
} from '../types/paper';
import { getRelatedPapers } from '../utils/paperSearch';
import { PaperCard } from './PaperCard';

interface PaperDetailsPageProps {
  paper: PaperRecord | null;
  allPapers: PaperRecord[];
  savedIds: string[];
  reports: PaperReport[];
  onToggleSave: (paperId: string) => void;
  onOpenDetails: (paper: PaperRecord) => void;
  onSubmitReport: (report: PaperReport) => void;
  onSelectCategory: (categoryId: CategoryId) => void;
  onNavigate: (route: PageRoute) => void;
}

const VERIFICATION_META: Record<
  VerificationStatus,
  { label: string; description: string; textClass: string; icon: typeof ShieldCheck }
> = {
  approved: {
    label: 'Approved & Verified',
    description: 'Reviewed for accuracy and approved for student reference.',
    textClass: 'text-[#0F766E]',
    icon: ShieldCheck,
  },
  pending: {
    label: 'Pending Verification',
    description: 'Submitted locally and awaiting verification. Not authorized for download.',
    textClass: 'text-amber-700',
    icon: Clock,
  },
  demo: {
    label: 'DEMO Sample (Not Verified)',
    description: 'Sample metadata and section outline only. No official document is attached.',
    textClass: 'text-slate-700',
    icon: FileText,
  },
  unavailable: {
    label: 'Unavailable',
    description: 'This paper entry is currently unavailable for preview or download.',
    textClass: 'text-red-700',
    icon: AlertCircle,
  },
};

const REPORT_REASONS = [
  'Incorrect subject name or code',
  'Wrong examination year or session',
  'Wrong university or board',
  'Wrong course, branch, or regulation',
  'Incomplete or misleading content',
  'Copyright or source concern',
  'Other',
];

export function PaperDetailsPage({
  paper,
  allPapers,
  savedIds,
  reports,
  onToggleSave,
  onOpenDetails,
  onSubmitReport,
  onSelectCategory,
  onNavigate,
}: PaperDetailsPageProps) {
  const [copied, setCopied] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reportError, setReportError] = useState('');

  const relatedPapers = useMemo(
    () => (paper ? getRelatedPapers(allPapers, paper, 3) : []),
    [allPapers, paper]
  );

  const paperReports = useMemo(
    () => (paper ? reports.filter((r) => r.paperId === paper.id) : []),
    [reports, paper]
  );

  // Clear message when a paper ID is missing or unavailable
  if (!paper) {
    return (
      <div className="bg-white py-16 md:py-24">
        <div className="mx-auto max-w-xl px-4 text-center sm:px-6">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5F7FA] text-slate-600">
            <AlertCircle className="h-6 w-6" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-semibold text-[#0B1F3A]">
            Paper Unavailable
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            The requested question paper could not be found or is no longer
            available in the local catalog.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="min-h-[44px] rounded-xl bg-[#0B1F3A] px-5 text-sm font-medium text-white hover:bg-[#132C4E]"
            >
              Browse Papers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="min-h-[44px] rounded-xl border border-slate-300 px-5 text-sm font-medium text-[#0B1F3A] hover:bg-slate-50"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const category = getCategoryById(paper.categoryId);
  const statusMeta = VERIFICATION_META[paper.verificationStatus];
  const StatusIcon = statusMeta.icon;
  const isSaved = savedIds.includes(paper.id);
  const isUnavailable = paper.verificationStatus === 'unavailable';

  // Strict authorization gate: Download button is ONLY rendered for approved, authorized documents with a real file
  const canDownload =
    paper.verificationStatus === 'approved' &&
    paper.isDownloadAuthorized === true &&
    paper.hasAuthorizedFile === true;

  const handleCopyRef = async () => {
    const reference = `${paper.code} — ${paper.title} (${paper.boardOrUniversity}, ${paper.course} ${paper.branch}, ${paper.semester}, ${paper.regulation}, ${paper.examType}, ${paper.year})`;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleReportSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmedEmail = reportEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setReportError('Enter a valid email address or leave it blank.');
      return;
    }

    onSubmitReport({
      id: `rep-${Date.now()}`,
      paperId: paper.id,
      paperCode: paper.code,
      reason: reportReason,
      details: reportDetails.trim(),
      reporterEmail: trimmedEmail,
      createdAt: new Date().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    });

    setReportError('');
    setReportDetails('');
    setReportEmail('');
    setIsReportOpen(false);
  };

  return (
    <div className="bg-white py-8 md:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="transition-colors hover:text-[#0B1F3A]"
          >
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="transition-colors hover:text-[#0B1F3A]"
          >
            Browse Papers
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
          <button
            type="button"
            onClick={() => onSelectCategory(paper.categoryId)}
            className="transition-colors hover:text-[#0B1F3A]"
          >
            {category.shortLabel}
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
          <span className="max-w-[200px] truncate font-medium text-[#0B1F3A] sm:max-w-xs">
            {paper.title}
          </span>
        </nav>

        <button
          type="button"
          onClick={() => onNavigate('browse')}
          className="mt-4 inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#0B1F3A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Browse Papers
        </button>

        {/* Main Header */}
        <header className="mt-4 flex flex-col gap-5 border-b border-slate-200 pb-7 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium">
              <span className={`inline-flex items-center gap-1.5 ${statusMeta.textClass}`}>
                <StatusIcon className="h-3.5 w-3.5" />
                {statusMeta.label}
              </span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-slate-500">{paper.code}</span>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-500">{paper.year}</span>
            </div>

            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
              {paper.title}
            </h1>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {paper.boardOrUniversity}
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              {paper.course}
              {paper.branch && paper.branch !== 'General' ? ` (${paper.branch})` : ''}
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              {paper.semester}
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              {paper.regulation}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canDownload && (
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#0F766E] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0D9488]"
              >
                Download PDF
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleSave(paper.id)}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                isSaved
                  ? 'bg-teal-50 text-[#0F766E] hover:bg-teal-100'
                  : 'bg-[#0B1F3A] text-white hover:bg-[#132C4E]'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
              {isSaved ? 'Saved' : 'Save Paper'}
            </button>

            <button
              type="button"
              onClick={handleCopyRef}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              {copied ? <Check className="h-4 w-4 text-[#0F766E]" /> : <Copy className="h-4 w-4 text-slate-500" />}
              {copied ? 'Copied' : 'Copy Ref'}
            </button>
          </div>
        </header>

        {/* Main Content Grid */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Document / PDF Preview Area */}
          <div className="lg:col-span-8">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F5F7FA]/60">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5">
                <h2 className="font-display text-sm font-semibold text-[#0B1F3A]">
                  PDF Preview
                </h2>
                {!isUnavailable && paper.outlineSections.length > 0 && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-[34px] items-center gap-1.5 text-xs font-medium text-[#0B1F3A] hover:text-[#0F766E]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Outline
                  </button>
                )}
              </div>

              {isUnavailable ? (
                <div className="px-6 py-16 text-center">
                  <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                    <AlertCircle className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold text-[#0B1F3A]">
                    This question paper is currently unavailable
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
                    {paper.unavailableReason ??
                      'No authorized PDF or preview is available for this record right now.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsReportOpen(true)}
                    className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-[#0B1F3A] hover:bg-slate-50"
                  >
                    <Flag className="h-4 w-4 text-slate-500" />
                    Report an issue
                  </button>
                </div>
              ) : (
                <div className="p-5 sm:p-7">
                  {/* Honest PDF / Authorization Notice */}
                  <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    <div>
                      <p className="font-medium text-[#0B1F3A]">
                        No PDF preview or download attached
                      </p>
                      <p className="mt-1">
                        Only approved and authorized documents are enabled for
                        PDF preview and download. Private storage URLs are never
                        exposed, and PAPERVAULT does not generate fake PDFs.
                        Below is the clearly labelled DEMO section outline.
                      </p>
                    </div>
                  </div>

                  {/* Clean Structured Outline Sheet */}
                  <div className="mt-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
                    <div className="border-b border-slate-200 pb-4 text-center">
                      <p className="font-mono text-[11px] font-medium text-[#0F766E]">
                        DEMO SAMPLE OUTLINE · NOT AN OFFICIAL QUESTION PAPER
                      </p>
                      <p className="mt-1.5 font-display text-lg font-semibold text-[#0B1F3A]">
                        {paper.boardOrUniversity}
                      </p>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {paper.title} ({paper.code})
                      </p>
                      <p className="mt-1 text-xs tabular-nums text-slate-500">
                        {paper.examType} · {paper.semester} · {paper.regulation} · {paper.duration} · Max {paper.maxMarks} marks
                      </p>
                    </div>

                    <div className="mt-6 space-y-6">
                      {paper.outlineSections.map((section, idx) => (
                        <div key={section.sectionTitle}>
                          <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
                            {`0${idx + 1}. ${section.sectionTitle}`}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                            {section.instruction}
                          </p>
                          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
                            {section.samplePrompts.map((prompt) => (
                              <li key={prompt}>{prompt}</li>
                            ))}
                          </ol>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right: Complete Metadata Specifications + Source + Report */}
          <aside className="space-y-6 lg:col-span-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                Paper Details
              </h2>

              <dl className="mt-4 divide-y divide-slate-100 text-sm">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">University / Board</dt>
                  <dd className="text-right font-medium text-[#0B1F3A]">{paper.boardOrUniversity}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Course</dt>
                  <dd className="text-right font-medium text-[#0B1F3A]">{paper.course}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Branch / Stream</dt>
                  <dd className="text-right font-medium text-[#0B1F3A]">{paper.branch}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Semester / Class</dt>
                  <dd className="text-right font-medium text-[#0B1F3A]">{paper.semester}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Subject Name</dt>
                  <dd className="text-right font-medium text-[#0B1F3A]">{paper.subject}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Subject Code</dt>
                  <dd className="text-right font-mono font-medium text-[#0B1F3A]">{paper.code}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Regulation</dt>
                  <dd className="text-right font-medium text-[#0B1F3A]">{paper.regulation}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Examination Year</dt>
                  <dd className="text-right font-mono tabular-nums font-medium text-[#0B1F3A]">{paper.year}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Examination Type</dt>
                  <dd className="text-right font-medium text-[#0B1F3A]">{paper.examType}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-slate-500">Medium</dt>
                  <dd className="text-right font-medium text-[#0B1F3A]">{paper.language}</dd>
                </div>
              </dl>
            </section>

            {/* Source & Verification */}
            <section className="rounded-2xl border border-slate-200 bg-[#F5F7FA]/70 p-5 sm:p-6">
              <h2 className="font-display text-sm font-semibold text-[#0B1F3A]">
                Source & Verification
              </h2>
              <p className={`mt-3 inline-flex items-center gap-1.5 text-sm font-semibold ${statusMeta.textClass}`}>
                <StatusIcon className="h-4 w-4 shrink-0" />
                {statusMeta.label}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {statusMeta.description}
              </p>

              <div className="mt-4 border-t border-slate-200/80 pt-3.5 text-xs leading-relaxed text-slate-600">
                <p className="font-medium text-[#0B1F3A]">Source information</p>
                <p className="mt-1">{paper.sourceInfo}</p>
              </div>

              {!canDownload && (
                <p className="mt-3.5 border-t border-slate-200/80 pt-3.5 text-xs leading-relaxed text-slate-500">
                  Download status: Disabled. Only approved and authorized
                  documents display a download button.
                </p>
              )}
            </section>

            {/* Report Incorrect Paper */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="font-display text-sm font-semibold text-[#0B1F3A]">
                Found an Error?
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Help keep Andhra Pradesh metadata accurate by flagging wrong
                subject codes, years, boards, or copyright issues.
              </p>

              {paperReports.length > 0 && (
                <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  {paperReports.length} local DEMO{' '}
                  {paperReports.length === 1 ? 'report' : 'reports'} logged for
                  this entry.
                </p>
              )}

              <button
                type="button"
                onClick={() => setIsReportOpen(true)}
                className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50"
              >
                <Flag className="h-4 w-4 text-slate-500" />
                Report Incorrect Paper
              </button>
            </section>
          </aside>
        </div>

        {/* Related Papers */}
        {relatedPapers.length > 0 && (
          <section className="mt-14 border-t border-slate-200 pt-10">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#0B1F3A] sm:text-2xl">
                  Related Papers
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Other DEMO sample structures matching this level, board, or
                  subject area.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectCategory(paper.categoryId)}
                className="self-start text-sm font-medium text-[#0F766E] hover:text-[#0B1F3A] sm:self-auto"
              >
                View more in {category.shortLabel}
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {relatedPapers.map((related) => (
                <PaperCard
                  key={related.id}
                  paper={related}
                  isSaved={savedIds.includes(related.id)}
                  onToggleSave={onToggleSave}
                  onPreview={onOpenDetails}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Report Incorrect Paper Modal */}
      {isReportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#061325]/55 p-0 backdrop-blur-xs sm:items-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          onClick={() => setIsReportOpen(false)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
              <div>
                <p className="text-xs font-medium text-[#0F766E]">
                  Local DEMO Report
                </p>
                <h2 id="report-modal-title" className="mt-1 font-display text-lg font-semibold text-[#0B1F3A]">
                  Report Incorrect Paper
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsReportOpen(false)}
                aria-label="Close report dialog"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleReportSubmit} className="space-y-4 px-6 py-5" noValidate>
              <p className="text-xs leading-relaxed text-slate-500">
                Reporting <span className="font-mono text-[#0B1F3A]">{paper.code}</span>.
                Reports are stored locally in your browser during this DEMO
                preview and are not sent to a server.
              </p>

              <div>
                <label htmlFor="report-reason" className="block text-xs font-medium text-[#0B1F3A]">
                  Issue Type
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#0B1F3A]"
                >
                  {REPORT_REASONS.map((reason) => (
                    <option key={reason} value={reason}>
                      {reason}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-details" className="block text-xs font-medium text-[#0B1F3A]">
                  Details (Optional)
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Describe what should be corrected..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0B1F3A]"
                />
              </div>

              <div>
                <label htmlFor="report-email" className="block text-xs font-medium text-[#0B1F3A]">
                  Email (Optional)
                </label>
                <input
                  id="report-email"
                  type="email"
                  value={reportEmail}
                  onChange={(e) => {
                    setReportEmail(e.target.value);
                    if (reportError) setReportError('');
                  }}
                  placeholder="you@example.com"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-[#0B1F3A]"
                />
              </div>

              {reportError && (
                <p className="text-xs font-medium text-red-700" role="alert">
                  {reportError}
                </p>
              )}

              <div className="safe-pb flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsReportOpen(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-xl bg-[#0B1F3A] px-5 text-sm font-medium text-white hover:bg-[#132C4E]"
                >
                  Submit Demo Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
