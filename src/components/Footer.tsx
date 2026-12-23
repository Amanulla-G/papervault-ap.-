import { ACADEMIC_CATEGORIES } from '../data/demoCatalog';
import { CategoryId, PageRoute } from '../types/paper';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
  onSelectCategory: (categoryId: CategoryId) => void;
}

const LEGAL_AND_SUPPORT_LINKS: { route: PageRoute; label: string }[] = [
  { route: 'about', label: 'About' },
  { route: 'contact', label: 'Contact' },
  { route: 'privacy', label: 'Privacy Policy' },
  { route: 'terms', label: 'Terms' },
  { route: 'copyright', label: 'Copyright Policy' },
  { route: 'help', label: 'Help' },
];

export function Footer({ onNavigate, onSelectCategory }: FooterProps) {
  return (
    <footer className="bg-[#0B1F3A] text-slate-300">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-lg font-bold tracking-tight text-white transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6]"
            >
              PAPERVAULT
            </button>
            <p className="mt-2 text-sm text-slate-300">
              Every Paper. One Place.
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              An Andhra Pradesh-focused question paper discovery platform built
              for School, Intermediate, Degree, Engineering, Diploma, and
              Postgraduate learners.
            </p>
            <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-400">
              DEMO notice: Sample papers, submissions, and login state run
              locally in your browser for preview purposes. No official PDF
              archive or backend server is connected yet.
            </p>
          </div>

          <div className="md:col-span-4">
            <h2 className="font-display text-sm font-semibold text-white">
              Education Levels
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {ACADEMIC_CATEGORIES.map((category) => (
                <li key={category.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category.id)}
                    className="text-left text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6]"
                  >
                    {category.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-display text-sm font-semibold text-white">
              Information & Policies
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm md:grid-cols-1">
              {LEGAL_AND_SUPPORT_LINKS.map((link) => (
                <li key={link.route}>
                  <button
                    type="button"
                    onClick={() => onNavigate(link.route)}
                    className="text-left text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14B8A6]"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} PAPERVAULT. Frontend Demo Preview.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => onNavigate('browse')}
              className="hover:text-white"
            >
              Browse Papers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('submit')}
              className="hover:text-white"
            >
              Submit Paper
            </button>
            <button
              type="button"
              onClick={() => onNavigate('saved')}
              className="hover:text-white"
            >
              Saved Papers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="hover:text-white"
            >
              Admin Dashboard (DEMO)
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
