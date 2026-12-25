import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AdminDashboard } from '../components/admin/AdminDashboard';
import { AdminLogin } from '../components/admin/AdminLogin';
import { ADMIN_UID, auth } from '../lib/firebase';

export const AdminPage: React.FC = () => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [unauthorizedError, setUnauthorizedError] = useState<string | null>(null);

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);

    const prevTitle = document.title;
    document.title = 'OkEight Admin';

    return () => {
      document.head.removeChild(meta);
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser !== null && currentUser.uid !== ADMIN_UID) {
        setUser(null);
        setUnauthorizedError(
          'This account is not authorized to manage OkEight. You have been signed out.',
        );
        setAuthReady(true);
        try {
          await signOut(auth);
        } catch {
          // Non-fatal; access remains blocked.
        }
        return;
      }

      if (currentUser !== null && currentUser.uid === ADMIN_UID) {
        setUnauthorizedError(null);
      }

      setUser(currentUser);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  if (!authReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#000000] text-sm text-[#9CA3AF]">
        Loading...
      </div>
    );
  }

  return user === null || user.uid !== ADMIN_UID ? (
    <AdminLogin initialError={unauthorizedError} />
  ) : (
    <AdminDashboard />
  );
};
