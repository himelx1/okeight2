import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gamepad2, Home, LayoutGrid } from 'lucide-react';

interface NavTab {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  match: (pathname: string) => boolean;
}

const TABS: NavTab[] = [
  {
    to: '/',
    label: 'Home',
    icon: Home,
    match: (path) => path === '/' || path.startsWith('/browse') || path.startsWith('/tag'),
  },
  {
    to: '/apps',
    label: 'Apps',
    icon: LayoutGrid,
    match: (path) => path === '/apps',
  },
  {
    to: '/games',
    label: 'Games',
    icon: Gamepad2,
    match: (path) => path === '/games',
  },
];

export const BottomNav: React.FC = () => {
  const { pathname } = useLocation();

  const handleClick = (active: boolean) => {
    if (active) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-safe">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto grid w-full max-w-[310px] grid-cols-3 gap-1 rounded-2xl border border-[rgba(255,255,255,0.2)] bg-[#08080C]/90 p-1 shadow-[0_12px_36px_rgba(0,0,0,0.6)] backdrop-blur-xl"
      >
        {TABS.map(({ to, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={to}
              to={to}
              onClick={() => handleClick(active)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1D5BFF] ${
                active
                  ? 'accent-btn'
                  : 'text-[#9CA3AF] hover:bg-white/5 hover:text-[#FFFFFF]'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FFFFFF]' : ''}`} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
