import { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, Building2, FilePlus2, Search } from 'lucide-react';
import {
  ACADEMIC_CATEGORIES,
  AP_BOARDS_OVERVIEW,
  DEMO_PAPERS,
  MEDIA_ASSETS,
} from '../data/demoCatalog';
import { CategoryId, PageRoute, PaperRecord } from '../types/paper';
import { CategoryCard } from './CategoryCard';
import { PaperCard } from './PaperCard';
import { SafeImage } from './SafeImage';

interface HomePageProps {
  savedIds: string[];
  onToggleSave: (paperId: string) => void;
  onPreviewPaper: (paper: PaperRecord) => void;
  onSearchSubmit: (query: string) => void;
  onSelectCategory: (categoryId: CategoryId) => void;
  onSelectBoard: (boardName: string) => void;
  onNavigate: (route: PageRoute) => void;
}

const FEATURED_TABS: { id: CategoryId | 'all'; label: string }[] = [
  { id: 'all', label: 'All Levels' },
  { id: 'school', label: 'School' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'degree', label: 'Degree' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'diploma', label: 'Diploma' },
  { id: 'postgraduate', label: 'PG' },
];

const QUICK_SEARCH_TERMS = [
  'SSC Mathematics',
  'BIEAP Physics',
  'JNTUK Operating Systems',
  'SBTET Applied Math',
];

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    title: 'Pick your education level',
    description:
      'Start from School, Intermediate, Degree, Engineering, Diploma, or Postgraduate streams tailored to Andhra Pradesh curricula.',
  },
  {
    number: '02',
    title: 'Filter by board, subject, or year',
    description:
      'Narrow down previous-year layouts using clean filters for BSEAP, BIEAP, JNTUK, JNTUA, SBTET AP, and state universities.',
  },
  {
    number: '03',
    title: 'Preview structure and save',
    description:
      'Inspect the question paper blueprint cleanly on mobile or desktop and bookmark references locally for quick revision.',
  },
];

export function HomePage({
  savedIds,
  onToggleSave,
  onPreviewPaper,
  onSearchSubmit,
  onSelectCategory,
  onSelectBoard,
  onNavigate,
}: HomePageProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [activeTab, setActiveTab] = useState<CategoryId | 'all'>('all');

  const recentPapers = useMemo(() => {
    const filtered =
      activeTab === 'all'
        ? DEMO_PAPERS
        : DEMO_PAPERS.filter((paper) => paper.categoryId === activeTab);
    return [...filtered]
      .sort((a, b) => b.year - a.year)
      .slice(0, 6);
  }, [activeTab]);

  const handleHeroSearch = (event: FormEvent) => {
    event.preventDefault();
    onSearchSubmit(heroQuery.trim());
  };

  return (
    <div className="bg-white">
      {/* 2–4. Hero Section with Headline, Subtitle, and Prominent Search Bar */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 md:pb-16 md:pt-16">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-sm font-medium text-[#0F766E]">
              Andhra Pradesh Academic Archive
            </p>
            <h1 className="mt-3 font-display text-[clamp(2.4rem,4.6vw,3.85rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#0B1F3A]">
              Every Paper.
              <br />
              One Place.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-[17px]">
              Discover Andhra Pradesh previous-year question papers across
              School, Intermediate, Degree, Engineering, Diploma, and
              Postgraduate exams in a fast, uncluttered library.
            </p>

            <form
              onSubmit={handleHeroSearch}
              role="search"
              className="mt-8 flex max-w-xl flex-col gap-2.5 sm:flex-row"
            >
              <label htmlFor="hero-search" className="sr-only">
                Search question papers by subject, board, or year
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="hero-search"
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search subject, university, board, or year..."
                  className="h-13 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-[#0B1F3A] shadow-xs placeholder:text-slate-400 transition-colors focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20 sm:text-[15px]"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-13 items-center justify-center rounded-xl bg-[#0B1F3A] px-6 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#132C4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
              >
                Search
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
              <span>Popular:</span>
              {QUICK_SEARCH_TERMS.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => onSearchSubmit(term)}
                  className="font-medium text-[#0B1F3A] underline-offset-4 transition-colors hover:text-[#0F766E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F5F7FA]">
              <SafeImage
                src={MEDIA_ASSETS.heroDesk}
                alt="Minimalist white academic desk with blank paper stack, deep navy pen, and sleek tablet"
                fallbackLabel="PAPERVAULT"
                className="aspect-[16/10] w-full object-cover lg:aspect-auto lg:h-full"
              />
            </div>
          </div>
        </div>

        {/* Full-width summary metrics strip */}
        <dl className="mt-12 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-slate-200 pt-8 sm:grid-cols-4 md:mt-16">
          <div>
            <dt className="text-xs text-slate-500">Education Streams</dt>
            <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0B1F3A]">
              6
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">AP Boards & Universities</dt>
            <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0B1F3A]">
              {AP_BOARDS_OVERVIEW.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">DEMO Sample Papers</dt>
            <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0B1F3A]">
              {DEMO_PAPERS.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Saved on This Device</dt>
            <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#0F766E]">
              {savedIds.length}
            </dd>
          </div>
        </dl>
      </section>

      {/* 5. Education Category Cards */}
      <section className="border-t border-slate-200/70 bg-[#F5F7FA] py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0B1F3A] sm:text-3xl">
                Browse by Education Level
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Explore structured paper layouts for every academic stage in
                Andhra Pradesh.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="inline-flex min-h-[40px] items-center gap-1.5 self-start text-sm font-medium text-[#0B1F3A] transition-colors hover:text-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] whitespace-nowrap shrink-0 sm:self-auto"
            >
              Full directory
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {ACADEMIC_CATEGORIES.map((category, index) => (
              <CategoryCard
                key={category.id}
                category={category}
                index={index}
                onSelect={onSelectCategory}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Recently Added Papers (Clearly Labelled DEMO) */}
      <section className="bg-white py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-[#0F766E]">
                Sample Preview · All Entries Labelled DEMO
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#0B1F3A] sm:text-3xl">
                Recently Added Papers
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Illustrative DEMO question paper layouts demonstrating syllabus
                sections, duration, and mark distributions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="inline-flex min-h-[40px] items-center gap-1.5 self-start text-sm font-medium text-[#0B1F3A] transition-colors hover:text-[#0F766E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] whitespace-nowrap shrink-0 sm:self-auto"
            >
              Browse all papers
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Filter recently added demo papers"
            className="mt-7 flex items-center gap-1.5 overflow-x-auto pb-2"
          >
            {FEATURED_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-[#F5F7FA] text-slate-600 hover:bg-slate-200/70 hover:text-[#0B1F3A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {recentPapers.map((paper) => (
              <PaperCard
                key={paper.id}
                paper={paper}
                isSaved={savedIds.includes(paper.id)}
                onToggleSave={onToggleSave}
                onPreview={onPreviewPaper}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Popular Universities & Education Boards */}
      <section className="border-t border-slate-200/70 bg-[#F5F7FA] py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0B1F3A] sm:text-3xl">
                Popular Universities & Education Boards
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Jump directly to DEMO paper structures grouped by Andhra
                Pradesh state boards and major universities.
              </p>

              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                <SafeImage
                  src={MEDIA_ASSETS.libraryArchive}
                  alt="Serene modern university reading hall with white vaulted arches and deep navy chairs"
                  fallbackLabel="Andhra Pradesh Universities"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7 lg:content-center">
              {AP_BOARDS_OVERVIEW.map((board) => (
                <button
                  key={board.name}
                  type="button"
                  onClick={() => onSelectBoard(board.name)}
                  className="group flex items-start justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-5 text-left transition-colors duration-150 hover:border-[#0B1F3A]/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[#0B1F3A]">
                      <Building2 className="h-4 w-4 shrink-0 text-[#0F766E]" strokeWidth={1.75} />
                      <span className="font-display text-[15px] font-semibold">
                        {board.name}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                      {board.scope}
                    </p>
                  </div>
                  <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-[#0B1F3A]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. How PAPERVAULT Works */}
      <section className="bg-white py-14 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#0B1F3A] sm:text-3xl">
              How PAPERVAULT Works
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Three straightforward steps built for fast scanning on both phones
              and laptops.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 border-t border-slate-200 pt-8 md:grid-cols-3 md:gap-10">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div key={step.number}>
                <p className="font-mono text-xs font-medium tabular-nums text-[#0F766E]">
                  {step.number}
                </p>
                <h3 className="mt-2.5 font-display text-lg font-semibold text-[#0B1F3A]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Student Paper Contribution Section */}
      <section className="border-t border-slate-200/70 bg-white pb-16 pt-4 md:pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 rounded-2xl bg-[#0B1F3A] p-7 text-white sm:p-10 lg:grid-cols-12 lg:items-center lg:p-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium text-[#5EEAD4]">
                Student Contribution
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                Help Future Students Prepare Better
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Have a previous-year question paper from your school, college,
                or university in Andhra Pradesh? Use the contribution workflow
                to test submitting metadata and a paper reference.
              </p>
              <p className="mt-3 text-xs text-slate-400">
                DEMO notice: Submissions currently stay in your browser’s local
                preview queue and are not uploaded to a remote server.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:col-span-5 lg:justify-end">
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-white px-6 py-2.5 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B1F3A] whitespace-nowrap"
              >
                <FilePlus2 className="h-4 w-4" />
                Submit a Paper
              </button>
              <button
                type="button"
                onClick={() => onNavigate('help')}
                className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-white/25 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6] whitespace-nowrap"
              >
                View Guidelines
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
