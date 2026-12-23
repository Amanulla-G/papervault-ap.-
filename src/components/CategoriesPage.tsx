import { ArrowRight, ChevronRight } from 'lucide-react';
import {
  ACADEMIC_CATEGORIES,
  getDemoCountForCategory,
  MEDIA_ASSETS,
} from '../data/demoCatalog';
import { CategoryId, PageRoute } from '../types/paper';
import { SafeImage } from './SafeImage';

interface CategoriesPageProps {
  onSelectCategory: (categoryId: CategoryId, preset?: { course?: string; branch?: string }) => void;
  onNavigate: (route: PageRoute) => void;
}

export function CategoriesPage({ onSelectCategory, onNavigate }: CategoriesPageProps) {
  return (
    <div className="bg-white py-8 md:py-14">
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
          <span className="font-medium text-[#0B1F3A]">Categories</span>
        </nav>

        <div className="mt-5 max-w-2xl">
          <p className="text-xs font-medium text-[#0F766E]">
            Andhra Pradesh Academic Directory · DEMO Structure
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1F3A] sm:text-4xl">
            Browse Every Education Level
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
            Jump directly into any class, intermediate stream, degree course,
            engineering branch, polytechnic discipline, or postgraduate program.
          </p>
        </div>

        {/* Highlight Visual Pair */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F5F7FA]">
            <SafeImage
              src={MEDIA_ASSETS.schoolInter}
              alt="Neatly aligned white academic notebooks and geometry compass"
              fallbackLabel="School & Intermediate"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="p-5">
              <p className="text-xs font-medium text-[#0F766E]">Foundation Streams</p>
              <h2 className="mt-1 font-display text-lg font-semibold text-[#0B1F3A]">
                School (6–10, SSC) & Intermediate
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Direct paths for SCERT AP, BSEAP SSC, and BIEAP across MPC, BiPC, MEC, CEC, HEC, and Vocational.
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F5F7FA]">
            <SafeImage
              src={MEDIA_ASSETS.engineeringTech}
              alt="White engineering grid sheets with brushed aluminum ruler and deep navy pen"
              fallbackLabel="Technical & University"
              className="aspect-[16/10] w-full object-cover"
            />
            <div className="p-5">
              <p className="text-xs font-medium text-[#0F766E]">Higher & Technical Streams</p>
              <h2 className="mt-1 font-display text-lg font-semibold text-[#0B1F3A]">
                Degree, Engineering, Diploma & PG
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Filterable by university, course, branch, semester, regulation, and subject across AP institutions.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Sub-Track Directory */}
        <div className="mt-12 divide-y divide-slate-200 border-y border-slate-200">
          {ACADEMIC_CATEGORIES.map((category, idx) => {
            const count = getDemoCountForCategory(category.id);
            return (
              <article
                key={category.id}
                className="grid grid-cols-1 gap-6 py-8 lg:grid-cols-12 lg:items-start"
              >
                <div className="lg:col-span-4">
                  <p className="font-mono text-xs tabular-nums text-slate-400">
                    {String(idx + 1).padStart(2, '0')} · {category.audience}
                  </p>
                  <h3 className="mt-1.5 font-display text-xl font-semibold text-[#0B1F3A]">
                    <button
                      type="button"
                      onClick={() => onSelectCategory(category.id)}
                      className="text-left transition-colors hover:text-[#0F766E]"
                    >
                      {category.title}
                    </button>
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-500">
                    {category.boards.join(' · ')}
                  </p>
                </div>

                <div className="space-y-3 lg:col-span-5">
                  <p className="text-sm leading-relaxed text-slate-600">
                    {category.description}
                  </p>

                  {category.courses.length > 1 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
                      <span className="font-medium text-slate-500">
                        {category.courseFilterLabel}:
                      </span>
                      {category.courses.map((course) => (
                        <button
                          key={course}
                          type="button"
                          onClick={() => onSelectCategory(category.id, { course })}
                          className="min-h-[30px] rounded-md border border-slate-200 bg-[#F5F7FA] px-2.5 py-1 font-medium text-[#0B1F3A] transition-colors hover:border-[#0D9488] hover:text-[#0F766E]"
                        >
                          {course}
                        </button>
                      ))}
                    </div>
                  )}

                  {category.branches.length > 1 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs">
                      <span className="font-medium text-slate-500">
                        {category.branchFilterLabel}:
                      </span>
                      {category.branches.map((branch) => (
                        <button
                          key={branch}
                          type="button"
                          onClick={() => onSelectCategory(category.id, { branch })}
                          className="min-h-[30px] rounded-md border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 transition-colors hover:border-[#0D9488] hover:text-[#0F766E]"
                        >
                          {branch}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex lg:col-span-3 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category.id)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-[#0B1F3A] transition-colors hover:border-[#0B1F3A] hover:bg-[#0B1F3A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] whitespace-nowrap"
                  >
                    Open {count} DEMO
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
