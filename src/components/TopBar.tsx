import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SocialIconLink } from './SocialIconLink';

interface TopBarProps {
  transparentOverHero?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({ transparentOverHero = false }) => {
  const { settings } = useStore();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY >= 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showGlass = isScrolled || !transparentOverHero;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-200 pt-safe ${
        showGlass
          ? 'header-glass'
          : 'bg-transparent border-b-0 shadow-none backdrop-blur-none'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="flex min-h-[44px] shrink-0 items-center text-[19px] font-extrabold tracking-[-0.03em] text-white whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:outline-[#1D5BFF]"
        >
          OkEight
        </Link>

        <div className="flex shrink-0 items-center gap-0.5">
          <SocialIconLink platform={settings.socialPlatform} url={settings.socialUrl ?? ''} />

          <Link
            to="/search"
            aria-label="Search catalog"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#1D5BFF]"
          >
            <Search className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </div>
    </header>
  );
};
