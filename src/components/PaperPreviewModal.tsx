import { useEffect, useState } from 'react';
import { Bookmark, Check, Copy, Printer, X } from 'lucide-react';
import { PaperRecord } from '../types/paper';

interface PaperPreviewModalProps {
  paper: PaperRecord | null;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (paperId: string) => void;
}

export function PaperPreviewModal({
  paper,
  isSaved,
  onClose,
  onToggleSave,
}: PaperPreviewModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!paper) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [paper, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [paper?.id]);

  if (!paper) return null;

  const handleCopyRef = async () => {
    const reference = `${paper.code} — ${paper.title} (${paper.boardOrUniversity}, ${paper.course} ${paper.branch}, ${paper.semester}, ${paper.regulation}, ${paper.examType}, ${paper.year}) [DEMO SAMPLE]`;
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#061325]/55 p-0 backdrop-blur-xs sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paper-preview-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300 sm:hidden" aria-hidden="true" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">
              {paper.isUserSubmitted ? 'DEMO Local Submission' : 'DEMO Sample Layout'}
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono text-slate-500">{paper.code}</span>
            </p>
            <h2
              id="paper-preview-title"
              className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0B1F3A] sm:text-2xl"
            >
              {paper.title}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {paper.boardOrUniversity}
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              {paper.course}
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              {paper.branch}
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span className="tabular-nums">{paper.year}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close paper preview"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
          <div className="rounded-xl bg-[#F5F7FA] p-4 text-sm leading-relaxed text-slate-600">
            <strong className="font-semibold text-[#0B1F3A]">DEMO notice:</strong>{' '}
            This preview demonstrates how PAPERVAULT organizes question paper
            metadata and section outlines. It is sample placeholder content and
            is not a verified official university or board document.
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-b border-slate-200 pb-6 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500">Exam Type</dt>
              <dd className="mt-1 font-medium text-[#0B1F3A]">{paper.examType}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Semester / Term</dt>
              <dd className="mt-1 font-medium text-[#0B1F3A]">{paper.semester}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Regulation</dt>
              <dd className="mt-1 font-medium text-[#0B1F3A]">{paper.regulation}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Subject</dt>
              <dd className="mt-1 font-medium text-[#0B1F3A]">{paper.subject}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Duration</dt>
              <dd className="mt-1 font-medium tabular-nums text-[#0B1F3A]">{paper.duration}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Max Marks</dt>
              <dd className="mt-1 font-medium tabular-nums text-[#0B1F3A]">{paper.maxMarks}</dd>
            </div>
          </dl>

          <div className="mt-6 space-y-6">
            {paper.outlineSections.map((section, idx) => (
              <section key={section.sectionTitle}>
                <h3 className="font-display text-base font-semibold text-[#0B1F3A]">
                  {`0${idx + 1}. ${section.sectionTitle}`}
                </h3>
                <p className="mt-1 text-sm text-slate-500">{section.instruction}</p>
                <ol className="mt-3 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-slate-700">
                  {section.samplePrompts.map((prompt) => (
                    <li key={prompt}>{prompt}</li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </div>

        <div className="safe-pb flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:px-7">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyRef}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            >
              {copied ? <Check className="h-4 w-4 text-[#0F766E]" /> : <Copy className="h-4 w-4 text-slate-500" />}
              {copied ? 'Copied' : 'Copy Ref'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
            >
              <Printer className="h-4 w-4 text-slate-500" />
              Print Outline
            </button>
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(paper.id)}
            className={`inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-lg px-5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 ${
              isSaved
                ? 'bg-teal-50 text-[#0F766E] hover:bg-teal-100'
                : 'bg-[#0B1F3A] text-white hover:bg-[#132C4E]'
            }`}
          >
            <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Save Paper'}
          </button>
        </div>
      </div>
    </div>
  );
}
