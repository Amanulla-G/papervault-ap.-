import { FilePlus2, Home, Info, LogOut, Search, User } from 'lucide-react';
import { DemoUser, PageRoute } from '../types/paper';

interface NavbarProps {
  activeRoute: PageRoute;
  savedCount: number;
  demoUser: DemoUser | null;
  onNavigate: (route: PageRoute) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

const DESKTOP_NAV: { route: PageRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'browse', label: 'Browse Papers' },
  { route: 'submit', label: 'Submit Paper' },
  { route: 'about', label: 'About' },
];

const MOBILE_TABS: { route: PageRoute; label: string; icon: typeof Home }[] = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'browse', label: 'Browse', icon: Search },
  { route: 'submit', label: 'Submit', icon: FilePlus2 },
  { route: 'about', label: 'About', icon: Info },
];

function BrandMark() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#0B1F3A" />
      <path
        d="M7.5 7.5H13.5L16.5 10.5V16.5H7.5V7.5Z"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M13 7.5V11H16.5"
        stroke="#14B8A6"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M10 13.75H14"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Navbar({
  activeRoute,
  savedCount,
  demoUser,
  onNavigate,
  onOpenLogin,
  onLogout,
}: NavbarProps) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 md:h-16 md:gap-8">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2.5 font-display text-[17px] font-bold tracking-tight text-[#0B1F3A] transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 whitespace-nowrap shrink-0"
          >
            <BrandMark />
            <span>PAPERVAULT</span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 md:flex"
          >
            {DESKTOP_NAV.map((item) => {
              const isActive = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className={`relative py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#0B1F3A]'
                      : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#0D9488]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {demoUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('saved')}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-[#F5F7FA] px-3 py-1.5 text-xs font-medium text-[#0B1F3A] transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] whitespace-nowrap sm:text-sm"
                  title={`Saved papers (${savedCount})`}
                >
                  <User className="h-4 w-4 text-[#0F766E]" />
                  <span className="max-w-[96px] truncate sm:max-w-[130px]">
                    {demoUser.name}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Log out of demo session"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1F3A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex min-h-[38px] items-center justify-center rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#132C4E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2 whitespace-nowrap shrink-0 md:min-h-[40px] md:px-5 md:text-sm"
              >
                Login
              </button>
            )}
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="safe-pb fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeRoute === tab.route;
          return (
            <button
              key={tab.route}
              type="button"
              onClick={() => onNavigate(tab.route)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0D9488] ${
                isActive ? 'text-[#0F766E]' : 'text-slate-500'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.2 : 1.75} />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
