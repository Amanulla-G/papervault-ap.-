import { ArrowRight, Bookmark, Trash2 } from 'lucide-react';
import { PageRoute, PaperRecord } from '../types/paper';
import { PaperCard } from './PaperCard';

interface SavedPageProps {
  papers: PaperRecord[];
  savedIds: string[];
  onToggleSave: (paperId: string) => void;
  onClearSaved: () => void;
  onPreviewPaper: (paper: PaperRecord) => void;
  onNavigate: (route: PageRoute) => void;
}

export function SavedPage({
  papers,
  savedIds,
  onToggleSave,
  onClearSaved,
  onPreviewPaper,
  onNavigate,
}: SavedPageProps) {
  const savedPapers = papers.filter((paper) => savedIds.includes(paper.id));

  return (
    <div className="bg-white py-10 md:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#0F766E]">
              Stored Locally on This Device
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
              Saved Papers
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Your bookmarked DEMO paper outlines remain available in this browser
              without requiring an account or backend server.
            </p>
          </div>

          {savedPapers.length > 0 && (
            <button
              type="button"
              onClick={onClearSaved}
              className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 sm:self-auto"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all saved
            </button>
          )}
        </div>

        {savedPapers.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {savedPapers.map((paper) => (
              <PaperCard
                key={paper.id}
                paper={paper}
                isSaved
                onToggleSave={onToggleSave}
                onPreview={onPreviewPaper}
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-[#F5F7FA]/60 px-6 py-16 text-center">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#0B1F3A] shadow-xs">
              <Bookmark className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold text-[#0B1F3A]">
              No saved papers yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Tap the bookmark icon on any DEMO question paper layout to keep it
              ready for quick reference here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B1F3A] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#132C4E]"
            >
              Browse DEMO papers
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
