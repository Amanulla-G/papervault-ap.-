import {
  ArrowRight,
  BookOpen,
  Cpu,
  GraduationCap,
  Layers,
  Library,
  Wrench,
} from 'lucide-react';
import { getDemoCountForCategory } from '../data/demoCatalog';
import { AcademicCategory, CategoryId } from '../types/paper';

const CATEGORY_ICONS: Record<CategoryId, typeof BookOpen> = {
  school: BookOpen,
  intermediate: Layers,
  degree: Library,
  engineering: Cpu,
  diploma: Wrench,
  postgraduate: GraduationCap,
};

interface CategoryCardProps {
  category: AcademicCategory;
  index: number;
  onSelect: (categoryId: CategoryId) => void;
}

export function CategoryCard({ category, index, onSelect }: CategoryCardProps) {
  const Icon = CATEGORY_ICONS[category.id];
  const numberLabel = String(index + 1).padStart(2, '0');
  const count = getDemoCountForCategory(category.id);

  return (
    <button
      type="button"
      onClick={() => onSelect(category.id)}
      className="group flex h-full w-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 text-left transition-colors duration-150 hover:border-[#0B1F3A]/30 hover:bg-[#F5F7FA]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
    >
      <div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F7FA] text-[#0B1F3A] transition-colors duration-150 group-hover:bg-[#0B1F3A] group-hover:text-white">
            <Icon className="h-[19px] w-[19px]" strokeWidth={1.75} />
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-400">
            {numberLabel}
          </span>
        </div>

        <h3 className="mt-5 font-display text-lg font-semibold text-[#0B1F3A]">
          {category.title}
        </h3>

        <p className="mt-1 text-xs font-medium text-[#0F766E]">
          {category.audience}
        </p>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          {category.description}
        </p>
      </div>

      <div className="mt-6 flex items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs">
        <span className="truncate text-slate-500">
          {category.boards.slice(0, 2).join(' · ')}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-[#0B1F3A] whitespace-nowrap shrink-0">
          <span className="tabular-nums">{count} DEMO</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  );
}
