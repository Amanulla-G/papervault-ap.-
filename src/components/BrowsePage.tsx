import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ChevronRight, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { ACADEMIC_CATEGORIES } from '../data/demoCatalog';
import { CategoryId, FilterState, PageRoute, PaperRecord, SortOption } from '../types/paper';
import {
  getActiveFilterEntries,
  getRecoveryHints,
  searchAndFilterPapers,
} from '../utils/paperSearch';
import { PaperCard } from './PaperCard';

interface BrowsePageProps {
  papers: PaperRecord[];
  filters: FilterState;
  savedIds: string[];
  recentSearches: string[];
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  onRecordSearch: (term: string) => void;
  onOpenCategoryPage: (categoryId: CategoryId) => void;
  onToggleSave: (paperId: string) => void;
  onPreviewPaper: (paper: PaperRecord) => void;
  onApplyRecentSearch: (term: string) => void;
  onClearRecentSearches: () => void;
  onNavigate: (route: PageRoute) => void;
}

export function BrowsePage({
  papers,
  filters,
  savedIds,
  recentSearches,
  onChangeFilters,
  onResetFilters,
  onRecordSearch,
  onOpenCategoryPage,
  onToggleSave,
  onPreviewPaper,
  onApplyRecentSearch,
  onClearRecentSearches,
  onNavigate,
}: BrowsePageProps) {
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);

  // Lock background scroll when Android mobile filter sheet is open
  useEffect(() => {
    if (!isMobileSheetOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [isMobileSheetOpen]);

  const facetOptions = useMemo(() => {
    return {
      boards: Array.from(new Set(papers.map((p) => p.boardOrUniversity))).sort(),
      courses: Array.from(new Set(papers.map((p) => p.course))).sort(),
      branches: Array.from(new Set(papers.map((p) => p.branch))).sort(),
      semesters: Array.from(new Set(papers.map((p) => p.semester))).sort(),
      regulations: Array.from(new Set(papers.map((p) => p.regulation))).sort(),
      subjects: Array.from(new Set(papers.map((p) => p.subject))).sort(),
      years: Array.from(new Set(papers.map((p) => p.year))).sort((a, b) => b - a),
      examTypes: Array.from(new Set(papers.map((p) => p.examType))).sort(),
    };
  }, [papers]);

  const filteredPapers = useMemo(
    () => searchAndFilterPapers(papers, filters),
    [papers, filters]
  );

  const activeFilters = useMemo(() => getActiveFilterEntries(filters), [filters]);

  const recoveryHints = useMemo(
    () => (filteredPapers.length === 0 ? getRecoveryHints(papers, filters) : []),
    [filteredPapers.length, papers, filters]
  );

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (filters.query.trim()) {
      onRecordSearch(filters.query.trim());
    }
  };

  const renderFilterFields = (prefix: string) => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <div>
        <label htmlFor={`${prefix}-code`} className="block text-[11px] font-medium text-slate-600">
          Subject Code
        </label>
        <input
          id={`${prefix}-code`}
          type="text"
          value={filters.subjectCode}
          onChange={(e) => onChangeFilters({ ...filters, subjectCode: e.target.value })}
          placeholder="e.g., DEMO-ENG-01"
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none md:h-10"
        />
      </div>

      <div>
        <label htmlFor={`${prefix}-level`} className="block text-[11px] font-medium text-slate-600">
          Education Level
        </label>
        <select
          id={`${prefix}-level`}
          value={filters.categoryId}
          onChange={(e) =>
            onChangeFilters({
              ...filters,
              categoryId: e.target.value as CategoryId | 'all',
            })
          }
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Levels</option>
          {ACADEMIC_CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.title}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-board`} className="block text-[11px] font-medium text-slate-600">
          University / Board
        </label>
        <select
          id={`${prefix}-board`}
          value={filters.board}
          onChange={(e) => onChangeFilters({ ...filters, board: e.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Boards / Universities</option>
          {facetOptions.boards.map((board) => (
            <option key={board} value={board}>
              {board}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-course`} className="block text-[11px] font-medium text-slate-600">
          Course / Class / Year
        </label>
        <select
          id={`${prefix}-course`}
          value={filters.course}
          onChange={(e) => onChangeFilters({ ...filters, course: e.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Courses</option>
          {facetOptions.courses.map((course) => (
            <option key={course} value={course}>
              {course}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-branch`} className="block text-[11px] font-medium text-slate-600">
          Branch / Stream
        </label>
        <select
          id={`${prefix}-branch`}
          value={filters.branch}
          onChange={(e) => onChangeFilters({ ...filters, branch: e.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Branches / Streams</option>
          {facetOptions.branches.map((branch) => (
            <option key={branch} value={branch}>
              {branch}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-semester`} className="block text-[11px] font-medium text-slate-600">
          Semester / Year Term
        </label>
        <select
          id={`${prefix}-semester`}
          value={filters.semester}
          onChange={(e) => onChangeFilters({ ...filters, semester: e.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Semesters</option>
          {facetOptions.semesters.map((semester) => (
            <option key={semester} value={semester}>
              {semester}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-regulation`} className="block text-[11px] font-medium text-slate-600">
          Regulation
        </label>
        <select
          id={`${prefix}-regulation`}
          value={filters.regulation}
          onChange={(e) => onChangeFilters({ ...filters, regulation: e.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Regulations</option>
          {facetOptions.regulations.map((reg) => (
            <option key={reg} value={reg}>
              {reg}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-subject`} className="block text-[11px] font-medium text-slate-600">
          Subject Name
        </label>
        <select
          id={`${prefix}-subject`}
          value={filters.subject}
          onChange={(e) => onChangeFilters({ ...filters, subject: e.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Subjects</option>
          {facetOptions.subjects.map((subject) => (
            <option key={subject} value={subject}>
              {subject}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-year`} className="block text-[11px] font-medium text-slate-600">
          Examination Year
        </label>
        <select
          id={`${prefix}-year`}
          value={filters.year}
          onChange={(e) => onChangeFilters({ ...filters, year: e.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs tabular-nums text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Years</option>
          {facetOptions.years.map((year) => (
            <option key={year} value={String(year)}>
              {year}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`${prefix}-examtype`} className="block text-[11px] font-medium text-slate-600">
          Examination Type
        </label>
        <select
          id={`${prefix}-examtype`}
          value={filters.examType}
          onChange={(e) => onChangeFilters({ ...filters, examType: e.target.value })}
          className="mt-1 h-11 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none md:h-10"
        >
          <option value="all">All Exam Types</option>
          {facetOptions.examTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  return (
    <div className="bg-white py-8 md:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="transition-colors hover:text-[#0B1F3A]"
          >
            Home
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
          <span className="font-medium text-[#0B1F3A]">Browse Papers</span>
        </nav>

        <div className="mt-4 max-w-2xl">
          <p className="text-xs font-medium text-[#0F766E]">
            Search All Available DEMO Records ({papers.length})
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
            Browse Question Papers
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            Combine keywords (e.g., “JNTUK R23 OS” or “2025 BIEAP Physics”) with
            filters for subject name, subject code, university or board, course,
            branch, semester, regulation, exam year, and exam type.
          </p>
        </div>

        {/* Dedicated category shortcuts */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="shrink-0 text-xs text-slate-500">Category pages:</span>
          {ACADEMIC_CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onOpenCategoryPage(category.id)}
              className="min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-[#0B1F3A] transition-colors hover:border-[#0B1F3A] hover:bg-[#F5F7FA]"
            >
              {category.shortLabel}
            </button>
          ))}
        </div>

        {/* Search & Filter Container */}
        <div className="mt-5 rounded-2xl border border-slate-200 bg-[#F5F7FA]/70 p-4 sm:p-5">
          <form onSubmit={handleSearchSubmit} role="search" className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor="browse-search" className="sr-only">
                Search by subject name, code, board, course, branch, semester, regulation, year, or exam type
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="browse-search"
                type="search"
                inputMode="search"
                enterKeyHint="search"
                value={filters.query}
                onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
                placeholder="Search subject, DEMO code, board, branch, R23, 2025..."
                className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-11 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, query: '' })}
                  aria-label="Clear search query"
                  className="absolute right-1 top-1/2 inline-flex min-h-[40px] min-w-[40px] -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-[#0B1F3A]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsMobileSheetOpen(true)}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-[#0B1F3A] md:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#0F766E]" />
              Filters{activeFilters.length > 0 ? ` (${activeFilters.length})` : ''}
            </button>

            <div className="hidden items-center gap-2 md:flex">
              <label htmlFor="desktop-sort" className="sr-only">
                Sort results
              </label>
              <select
                id="desktop-sort"
                value={filters.sortBy}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    sortBy: e.target.value as SortOption,
                  })
                }
                className="h-12 rounded-xl border border-slate-300 bg-white px-3 text-sm text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title">Title A–Z</option>
                <option value="subject">Subject A–Z</option>
                <option value="board">Board / Univ A–Z</option>
              </select>
            </div>
          </form>

          {/* Desktop 9-facet filter grid */}
          <div className="mt-4 hidden border-t border-slate-200/80 pt-4 md:block">
            {renderFilterFields('bf')}
          </div>

          {/* Mobile compact sort row */}
          <div className="mt-3 flex items-center justify-between gap-3 md:hidden">
            <label htmlFor="mobile-sort" className="text-xs font-medium text-slate-600">
              Sort order
            </label>
            <select
              id="mobile-sort"
              value={filters.sortBy}
              onChange={(e) =>
                onChangeFilters({
                  ...filters,
                  sortBy: e.target.value as SortOption,
                })
              }
              className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-[#0B1F3A]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="title">Title A–Z</option>
              <option value="subject">Subject A–Z</option>
              <option value="board">Board / Univ A–Z</option>
            </select>
          </div>

          {/* Recent searches */}
          {recentSearches.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-200/80 pt-3 text-xs text-slate-500">
              <span>Recent:</span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => onApplyRecentSearch(term)}
                  className="font-medium text-[#0B1F3A] underline-offset-2 hover:text-[#0F766E] hover:underline"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                onClick={onClearRecentSearches}
                className="ml-auto text-slate-400 hover:text-[#0B1F3A]"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {/* Removable Active Filter Chips */}
        {activeFilters.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeFilters.map((entry) => (
              <button
                key={entry.key}
                type="button"
                onClick={() =>
                  onChangeFilters({
                    ...filters,
                    [entry.key]: entry.clearValue,
                  })
                }
                aria-label={`Remove filter ${entry.label}: ${entry.value}`}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#0D9488]/35 bg-[#F0FDFA] px-2.5 py-1 text-xs font-medium text-[#0F766E] transition-colors hover:bg-teal-100"
              >
                <span className="text-slate-500">{entry.label}:</span>
                <span className="text-[#0B1F3A]">{entry.value}</span>
                <X className="h-3.5 w-3.5" />
              </button>
            ))}

            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-[34px] items-center gap-1 px-2 text-xs font-medium text-slate-600 underline-offset-2 hover:text-[#0B1F3A] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear all
            </button>
          </div>
        )}

        {/* Results Bar */}
        <div className="mt-5 flex items-center justify-between gap-4 border-b border-slate-100 pb-4 text-sm">
          <p className="text-slate-600">
            <span className="font-semibold tabular-nums text-[#0B1F3A]">
              {filteredPapers.length}
            </span>{' '}
            {filteredPapers.length === 1 ? 'DEMO record' : 'DEMO records'} matched
            {activeFilters.length > 0 && (
              <span className="text-slate-400">
                {' '}of <span className="tabular-nums">{papers.length}</span>
              </span>
            )}
          </p>
        </div>

        {/* Results Grid or Useful Honest Empty State */}
        {filteredPapers.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {filteredPapers.map((paper) => (
              <PaperCard
                key={paper.id}
                paper={paper}
                isSaved={savedIds.includes(paper.id)}
                onToggleSave={onToggleSave}
                onPreview={onPreviewPaper}
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-[#F5F7FA]/60 px-6 py-14 text-center">
            <p className="font-display text-lg font-semibold text-[#0B1F3A]">
              No matching DEMO papers found
            </p>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
              PAPERVAULT never generates fake search results. Your current
              combination of search text and filters matched 0 available DEMO
              records.
            </p>

            {recoveryHints.length > 0 && (
              <div className="mx-auto mt-6 max-w-lg">
                <p className="text-xs font-medium text-slate-500">
                  Relax one filter to view real matching DEMO records:
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {recoveryHints.map(({ entry, matchCount }) => (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() =>
                        onChangeFilters({
                          ...filters,
                          [entry.key]: entry.clearValue,
                        })
                      }
                      className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0B1F3A] transition-colors hover:border-[#0D9488] hover:text-[#0F766E]"
                    >
                      Remove {entry.label} ({entry.value}) ·{' '}
                      <span className="tabular-nums">{matchCount}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] rounded-xl bg-[#0B1F3A] px-5 text-sm font-medium text-white transition-colors hover:bg-[#132C4E]"
              >
                Clear all filters
              </button>
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 text-sm font-medium text-[#0B1F3A] transition-colors hover:bg-slate-50"
              >
                Submit missing paper
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Android Mobile Filter Bottom Sheet */}
      {isMobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-[#061325]/55 backdrop-blur-xs md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter question papers"
          onClick={() => setIsMobileSheetOpen(false)}
        >
          <div
            className="flex max-h-[86vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#0B1F3A]">
                Filter Papers
              </h2>
              <button
                type="button"
                onClick={() => setIsMobileSheetOpen(false)}
                aria-label="Close filters"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-5 py-5">
              {renderFilterFields('mf')}
            </div>

            <div className="safe-pb flex items-center gap-3 border-t border-slate-200 bg-white px-5 py-4">
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[46px] flex-1 rounded-xl border border-slate-300 text-sm font-medium text-[#0B1F3A]"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={() => setIsMobileSheetOpen(false)}
                className="min-h-[46px] flex-[2] rounded-xl bg-[#0B1F3A] text-sm font-medium text-white"
              >
                Show <span className="tabular-nums">{filteredPapers.length}</span> Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
