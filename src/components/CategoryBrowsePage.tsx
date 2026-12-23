import { useMemo, useState } from 'react';
import { ChevronRight, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { ACADEMIC_CATEGORIES, getCategoryById } from '../data/demoCatalog';
import { CategoryId, FilterState, PageRoute, PaperRecord, SortOption } from '../types/paper';
import {
  getActiveFilterEntries,
  getRecoveryHints,
  searchAndFilterPapers,
} from '../utils/paperSearch';
import { PaperCard } from './PaperCard';

interface CategoryBrowsePageProps {
  categoryId: CategoryId;
  allPapers: PaperRecord[];
  filters: FilterState;
  savedIds: string[];
  onSwitchCategory: (categoryId: CategoryId) => void;
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  onToggleSave: (paperId: string) => void;
  onPreviewPaper: (paper: PaperRecord) => void;
  onNavigate: (route: PageRoute) => void;
}

export function CategoryBrowsePage({
  categoryId,
  allPapers,
  filters,
  savedIds,
  onSwitchCategory,
  onChangeFilters,
  onResetFilters,
  onToggleSave,
  onPreviewPaper,
  onNavigate,
}: CategoryBrowsePageProps) {
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const category = getCategoryById(categoryId);

  const categoryPapers = useMemo(
    () => allPapers.filter((paper) => paper.categoryId === categoryId),
    [allPapers, categoryId]
  );

  const availableSubjects = useMemo(() => {
    return Array.from(
      new Set([...categoryPapers.map((p) => p.subject), ...category.popularSubjects])
    ).sort();
  }, [categoryPapers, category.popularSubjects]);

  const availableYears = useMemo(() => {
    return Array.from(new Set(categoryPapers.map((p) => p.year))).sort((a, b) => b - a);
  }, [categoryPapers]);

  const availableExamTypes = useMemo(() => {
    return Array.from(new Set(categoryPapers.map((p) => p.examType))).sort();
  }, [categoryPapers]);

  const scopedFilters = useMemo<FilterState>(
    () => ({ ...filters, categoryId }),
    [filters, categoryId]
  );

  const filteredPapers = useMemo(
    () => searchAndFilterPapers(categoryPapers, scopedFilters),
    [categoryPapers, scopedFilters]
  );

  const activeFilters = useMemo(
    () => getActiveFilterEntries(scopedFilters, { omitCategory: true }),
    [scopedFilters]
  );

  const recoveryHints = useMemo(
    () =>
      filteredPapers.length === 0
        ? getRecoveryHints(categoryPapers, scopedFilters, { omitCategory: true })
        : [],
    [filteredPapers.length, categoryPapers, scopedFilters]
  );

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
            onClick={() => onNavigate('categories')}
            className="transition-colors hover:text-[#0B1F3A]"
          >
            Categories
          </button>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
          <span className="font-medium text-[#0B1F3A]">{category.title}</span>
          {filters.course !== 'all' && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              <span className="text-slate-700">{filters.course}</span>
            </>
          )}
          {filters.branch !== 'all' && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              <span className="text-slate-700">{filters.branch}</span>
            </>
          )}
        </nav>

        {/* Category Header */}
        <div className="mt-5 flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0F766E]">
              DEMO Category Preview · {category.audience}
            </p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
              {category.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {category.description} All entries are unverified DEMO sample
              structures—never official university papers.
            </p>
          </div>
          <p className="text-xs text-slate-500 md:text-right">
            Boards & Universities
            <span className="mt-1 block font-medium text-[#0B1F3A]">
              {category.boards.join(' · ')}
            </span>
          </p>
        </div>

        {/* Sibling Category Switcher */}
        <div
          role="tablist"
          aria-label="Switch education category"
          className="mt-5 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {ACADEMIC_CATEGORIES.map((item) => {
            const isSelected = item.id === categoryId;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSwitchCategory(item.id)}
                className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  isSelected
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-[#F5F7FA] text-slate-600 hover:bg-slate-200/70 hover:text-[#0B1F3A]'
                }`}
              >
                {item.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Tailored Sub-Selectors */}
        <div className="mt-6 space-y-4">
          {category.courses.length > 1 && (
            <div>
              <p className="text-xs font-medium text-slate-500">
                Select {category.courseFilterLabel}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, course: 'all' })}
                  className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                    filters.course === 'all'
                      ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  All {category.courseFilterLabel === 'Class' ? 'Classes' : `${category.courseFilterLabel}s`}
                </button>
                {category.courses.map((course) => (
                  <button
                    key={course}
                    type="button"
                    onClick={() => onChangeFilters({ ...filters, course })}
                    className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                      filters.course === course
                        ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {course}
                  </button>
                ))}
              </div>
            </div>
          )}

          {category.branches.length > 1 && (
            <div>
              <p className="text-xs font-medium text-slate-500">
                Select {category.branchFilterLabel}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, branch: 'all' })}
                  className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                    filters.branch === 'all'
                      ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  All {category.branchFilterLabel === 'Branch' ? 'Branches' : `${category.branchFilterLabel}s`}
                </button>
                {category.branches.map((branch) => (
                  <button
                    key={branch}
                    type="button"
                    onClick={() => onChangeFilters({ ...filters, branch })}
                    className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                      filters.branch === branch
                        ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {branch}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Multi-facet Filter Panel */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-[#F5F7FA]/70 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <label htmlFor="cat-search" className="sr-only">
                Search inside {category.title}
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="cat-search"
                type="search"
                inputMode="search"
                enterKeyHint="search"
                value={filters.query}
                onChange={(e) => onChangeFilters({ ...filters, query: e.target.value })}
                placeholder={`Search ${category.shortLabel} subjects, codes, regulations...`}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/20"
              />
              {filters.query && (
                <button
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, query: '' })}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 inline-flex min-h-[38px] min-w-[38px] -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:text-[#0B1F3A]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-medium text-[#0B1F3A] md:hidden"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#0F766E]" />
              {showMobileFilters ? 'Hide Filters' : `More Filters${activeFilters.length ? ` (${activeFilters.length})` : ''}`}
            </button>
          </div>

          <div
            className={`mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid md:grid-cols-4 ${
              showMobileFilters ? 'grid' : 'hidden md:grid'
            }`}
          >
            <div>
              <label htmlFor="cat-code" className="block text-[11px] font-medium text-slate-500">
                Subject Code
              </label>
              <input
                id="cat-code"
                type="text"
                value={filters.subjectCode}
                onChange={(e) => onChangeFilters({ ...filters, subjectCode: e.target.value })}
                placeholder="e.g., DEMO-INT-01"
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 font-mono text-xs text-[#0B1F3A] placeholder:text-slate-400 focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cat-board" className="block text-[11px] font-medium text-slate-500">
                Board / University
              </label>
              <select
                id="cat-board"
                value={filters.board}
                onChange={(e) => onChangeFilters({ ...filters, board: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none"
              >
                <option value="all">All Boards</option>
                {category.boards.map((board) => (
                  <option key={board} value={board}>
                    {board}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-semester" className="block text-[11px] font-medium text-slate-500">
                Semester / Term
              </label>
              <select
                id="cat-semester"
                value={filters.semester}
                onChange={(e) => onChangeFilters({ ...filters, semester: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none"
              >
                <option value="all">All Semesters</option>
                {category.semesters.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-regulation" className="block text-[11px] font-medium text-slate-500">
                Regulation
              </label>
              <select
                id="cat-regulation"
                value={filters.regulation}
                onChange={(e) => onChangeFilters({ ...filters, regulation: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none"
              >
                <option value="all">All Regulations</option>
                {category.regulations.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-subject" className="block text-[11px] font-medium text-slate-500">
                Subject Name
              </label>
              <select
                id="cat-subject"
                value={filters.subject}
                onChange={(e) => onChangeFilters({ ...filters, subject: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none"
              >
                <option value="all">All Subjects</option>
                {availableSubjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-year" className="block text-[11px] font-medium text-slate-500">
                Examination Year
              </label>
              <select
                id="cat-year"
                value={filters.year}
                onChange={(e) => onChangeFilters({ ...filters, year: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs tabular-nums text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none"
              >
                <option value="all">All Years</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={String(yr)}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-examtype" className="block text-[11px] font-medium text-slate-500">
                Examination Type
              </label>
              <select
                id="cat-examtype"
                value={filters.examType}
                onChange={(e) => onChangeFilters({ ...filters, examType: e.target.value })}
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none"
              >
                <option value="all">All Exam Types</option>
                {availableExamTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cat-sort" className="block text-[11px] font-medium text-slate-500">
                Sort By
              </label>
              <select
                id="cat-sort"
                value={filters.sortBy}
                onChange={(e) =>
                  onChangeFilters({
                    ...filters,
                    sortBy: e.target.value as SortOption,
                  })
                }
                className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-[#0B1F3A] focus:border-[#0D9488] focus:outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="title">Title A–Z</option>
                <option value="subject">Subject A–Z</option>
                <option value="board">Board A–Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Removable active filter chips */}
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

        {/* Results Summary */}
        <div className="mt-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-4 text-sm">
          <p className="text-slate-600">
            Showing{' '}
            <span className="font-semibold tabular-nums text-[#0B1F3A]">
              {filteredPapers.length}
            </span>{' '}
            of <span className="tabular-nums">{categoryPapers.length}</span>{' '}
            DEMO {categoryPapers.length === 1 ? 'sample' : 'samples'} in {category.shortLabel}
          </p>
        </div>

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
              No DEMO layouts match this filter combination
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              PAPERVAULT does not fabricate search results. Relax one filter or
              submit a paper reference locally.
            </p>

            {recoveryHints.length > 0 && (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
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
                    className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-[#0B1F3A] hover:border-[#0D9488] hover:text-[#0F766E]"
                  >
                    Remove {entry.label} ({entry.value}) ·{' '}
                    <span className="tabular-nums">{matchCount}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] rounded-xl bg-[#0B1F3A] px-5 text-sm font-medium text-white hover:bg-[#132C4E]"
              >
                Reset filters
              </button>
              <button
                type="button"
                onClick={() => onNavigate('submit')}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-5 text-sm font-medium text-[#0B1F3A] hover:bg-slate-50"
              >
                Submit a paper
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
