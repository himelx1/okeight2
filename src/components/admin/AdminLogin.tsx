import React, { useState } from 'react';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { ADMIN_UID, auth } from '../../lib/firebase';

interface AdminLoginProps {
  initialError?: string | null;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ initialError = null }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Enter both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      if (credential.user.uid !== ADMIN_UID) {
        await signOut(auth);
        setError('This account is not authorized to manage OkEight.');
        return;
      }
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Incorrect email or password.');
      } else if (code === 'auth/operation-not-allowed') {
        setError('Email and password sign-in is not turned on yet.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many attempts. Please wait a moment and try again.');
      } else if (code === 'auth/invalid-email') {
        setError('Enter a valid email address.');
      } else {
        setError('Could not sign in. Check your details and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#000000] px-4 py-12 text-[#FFFFFF]">
      <div className="w-full max-w-sm rounded-2xl border border-[rgba(255,255,255,0.2)] bg-[#08080C] p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
        <div className="mb-6">
          <h1 className="text-xl font-bold tracking-[-0.02em] text-[#FFFFFF]">
            Admin Sign In
          </h1>
          <p className="mt-1 text-sm text-[#9CA3AF]">
            Sign in with your OkEight admin account.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold text-[#9CA3AF]"
            >
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000] px-3.5 text-sm text-[#FFFFFF] placeholder-[#9CA3AF]/60 focus:border-[#1D5BFF] focus:outline-none"
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold text-[#9CA3AF]"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000] px-3.5 text-sm text-[#FFFFFF] placeholder-[#9CA3AF]/60 focus:border-[#1D5BFF] focus:outline-none"
              placeholder="Enter password"
            />
          </div>

          {(error || initialError) && (
            <p
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
            >
              {error || initialError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="accent-btn min-h-[46px] w-full rounded-full px-5 text-sm font-bold transition-all disabled:opacity-50"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
};
