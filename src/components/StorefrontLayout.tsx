import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { Footer } from './Footer';
import { OfflineBanner } from './OfflineBanner';
import { TopBar } from './TopBar';

interface StorefrontLayoutProps {
  children: React.ReactNode;
  transparentOverHero?: boolean;
  hideBottomNav?: boolean;
}

export const StorefrontLayout: React.FC<StorefrontLayoutProps> = ({
  children,
  transparentOverHero = false,
  hideBottomNav = false,
}) => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-[#000000] text-[#FFFFFF]">
      <TopBar transparentOverHero={transparentOverHero} />

      <main key={pathname} className="page-enter flex-1 min-w-0">
        {children}
      </main>

      <Footer />
      <OfflineBanner />
      {!hideBottomNav && <BottomNav />}
    </div>
  );
};
