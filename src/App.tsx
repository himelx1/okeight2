import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ui/ToastProvider';
import { StoreProvider } from './context/StoreContext';
import { getAdminRoutePath } from './lib/firebase';
import { AppDetailPage } from './pages/AppDetailPage';
import { AppsPage } from './pages/AppsPage';
import { BrowsePage } from './pages/BrowsePage';
import { GamesPage } from './pages/GamesPage';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage })),
);

const adminRoutePath = getAdminRoutePath();

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <StoreProvider>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/apps" element={<AppsPage />} />
              <Route path="/games" element={<GamesPage />} />
              <Route path="/app/:slug" element={<AppDetailPage />} />
              <Route path="/item/:slug" element={<AppDetailPage />} />
              <Route path="/browse/:scope" element={<BrowsePage mode="scope" />} />
              <Route path="/tag/:tag" element={<BrowsePage mode="tag" />} />
              <Route path="/search" element={<SearchPage />} />
              <Route
                path={adminRoutePath}
                element={
                  <Suspense
                    fallback={
                      <div className="flex min-h-dvh items-center justify-center bg-[#000000] text-sm text-[#9CA3AF]">
                        Loading...
                      </div>
                    }
                  >
                    <AdminPage />
                  </Suspense>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </StoreProvider>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  );
}
