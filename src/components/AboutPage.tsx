import { ArrowRight } from 'lucide-react';
import { AP_BOARDS_OVERVIEW } from '../data/demoCatalog';
import { PageRoute } from '../types/paper';

interface AboutPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="bg-white py-10 md:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <p className="text-xs font-medium text-[#0F766E]">
          About PAPERVAULT
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
          One Calm Place for Andhra Pradesh Exam Preparation
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          Students across Andhra Pradesh often search through scattered blogs,
          chat forwards, and broken links to locate previous-year question
          papers. PAPERVAULT is designed to organize those resources into a
          fast, distraction-free, mobile-first discovery platform.
        </p>

        <div className="mt-10 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 sm:p-8">
          <h2 className="font-display text-lg font-semibold text-[#0B1F3A]">
            Transparency & DEMO Status
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            This release is strictly the <strong className="font-semibold text-[#0B1F3A]">frontend foundation and homepage</strong>.
            No backend database, user authentication, or official PDF file
            storage is active yet. All question paper listings are clearly
            labeled <strong className="font-semibold text-[#0B1F3A]">DEMO</strong>{' '}
            and contain representative section outlines purely to validate the
            navigation, filtering, preview, and bookmarking experience.
          </p>
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium text-[#0B1F3A]">Active in This Preview</dt>
              <dd className="mt-1 text-slate-600">
                Responsive navigation, search, category/board/year filters,
                DEMO paper outline preview, print/copy helpers, and local browser
                bookmarks.
              </dd>
            </div>
            <div>
              <dt className="font-medium text-[#0B1F3A]">Not Active Yet</dt>
              <dd className="mt-1 text-slate-600">
                Verified official PDFs, server-side database, admin upload
                moderation, and account sync across devices.
              </dd>
            </div>
          </dl>
        </div>

        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold text-[#0B1F3A]">
            Targeted Boards & Universities
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Planned curriculum taxonomy for future verified document indexing:
          </p>
          <ul className="mt-5 divide-y divide-slate-200 border-y border-slate-200">
            {AP_BOARDS_OVERVIEW.map((board) => (
              <li
                key={board.name}
                className="flex flex-col justify-between gap-0.5 py-3.5 sm:flex-row sm:items-center"
              >
                <span className="font-display text-sm font-semibold text-[#0B1F3A]">
                  {board.name}
                </span>
                <span className="text-xs text-slate-500">{board.scope}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onNavigate('browse')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B1F3A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#132C4E]"
          >
            Explore DEMO Catalog
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50"
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
