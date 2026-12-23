import { ArrowUpRight, Bookmark } from 'lucide-react';
import { PaperRecord } from '../types/paper';

interface PaperCardProps {
  paper: PaperRecord;
  isSaved: boolean;
  onToggleSave: (paperId: string) => void;
  onPreview: (paper: PaperRecord) => void;
}

export function PaperCard({ paper, isSaved, onToggleSave, onPreview }: PaperCardProps) {
  const isUnavailable = paper.verificationStatus === 'unavailable';
  const statusTag = isUnavailable
    ? 'Unavailable'
    : paper.isUserSubmitted
      ? 'DEMO Pending'
      : 'DEMO';

  return (
    <article className="group flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition-colors duration-150 hover:border-slate-300">
      <div>
        <div className="flex items-start justify-between gap-3">
          <p className={`text-xs font-medium ${isUnavailable ? 'text-red-700' : 'text-[#0F766E]'}`}>
            {statusTag}
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono text-slate-500">{paper.code}</span>
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-500">{paper.year}</span>
          </p>
          <button
            type="button"
            onClick={() => onToggleSave(paper.id)}
            aria-label={isSaved ? `Remove ${paper.title} from saved` : `Save ${paper.title}`}
            aria-pressed={isSaved}
            className={`-mr-2 -mt-2 inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
              isSaved
                ? 'text-[#0F766E] hover:bg-teal-50'
                : 'text-slate-400 hover:bg-slate-50 hover:text-[#0B1F3A]'
            }`}
          >
            <Bookmark className="h-[18px] w-[18px]" fill={isSaved ? 'currentColor' : 'none'} strokeWidth={1.8} />
          </button>
        </div>

        <h3 className="mt-2 font-display text-[17px] font-semibold leading-snug text-[#0B1F3A]">
          <button
            type="button"
            onClick={() => onPreview(paper)}
            className="text-left transition-colors hover:text-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
          >
            {paper.title}
          </button>
        </h3>

        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          {paper.boardOrUniversity}
          <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
          {paper.course}
          {paper.branch && paper.branch !== 'General' && (
            <>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              {paper.branch}
            </>
          )}
          <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
          {paper.semester}
          <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
          {paper.regulation}
        </p>

        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-slate-600">
          {paper.summary}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
        <span className="text-xs tabular-nums text-slate-500">
          {paper.examType}
          <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
          {paper.maxMarks} marks
        </span>

        <button
          type="button"
          onClick={() => onPreview(paper)}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap text-sm font-medium text-[#0B1F3A] transition-colors hover:text-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
        >
          View Details
          <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
      </div>
    </article>
  );
}
