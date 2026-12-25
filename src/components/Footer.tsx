import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';

export const Footer: React.FC = () => {
  const { settings } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[rgba(255,255,255,0.12)] bg-[#000000] px-4 pt-8 pb-28 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-bold tracking-[-0.02em] text-[#FFFFFF]">OkEight</p>
          {settings.footerText && (
            <p className="max-w-md text-xs text-[#9CA3AF]">{settings.footerText}</p>
          )}
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#9CA3AF]"
        >
          <Link to="/" className="transition-colors hover:text-[#60A5FA]">
            Home
          </Link>
          <Link to="/apps" className="transition-colors hover:text-[#60A5FA]">
            Apps
          </Link>
          <Link to="/games" className="transition-colors hover:text-[#60A5FA]">
            Games
          </Link>
          <Link to="/search" className="transition-colors hover:text-[#60A5FA]">
            Search
          </Link>
          <span className="text-[#9CA3AF]/60 tabular-nums">© {year}</span>
        </nav>
      </div>
    </footer>
  );
};
