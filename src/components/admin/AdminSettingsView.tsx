import React, { useEffect, useState } from 'react';
import { fetchStoreSettings, formatFirestoreErrorMessage, saveStoreSettings } from '../../lib/firebase';
import { DEFAULT_STORE_SETTINGS, FIELD_LIMITS, sanitizeHttpUrl } from '../../lib/validation';
import type { SocialPlatform } from '../../types/app';
import { SocialIconLink } from '../SocialIconLink';
import { CustomSelect } from '../ui/CustomSelect';
import { useToast } from '../ui/ToastProvider';

const PLATFORM_OPTIONS: Array<{ value: SocialPlatform; label: string }> = [
  { value: 'none', label: 'None (hidden)' },
  { value: 'discord', label: 'Discord' },
  { value: 'x', label: 'X (Twitter)' },
  { value: 'instagram', label: 'Instagram' },
];

export const AdminSettingsView: React.FC = () => {
  const { showToast } = useToast();
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatform>(
    DEFAULT_STORE_SETTINGS.socialPlatform,
  );
  const [socialUrl, setSocialUrl] = useState(DEFAULT_STORE_SETTINGS.socialUrl ?? '');
  const [footerText, setFooterText] = useState(DEFAULT_STORE_SETTINGS.footerText ?? '');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchStoreSettings().then((settings) => {
      if (!active) return;
      setSocialPlatform(settings.socialPlatform);
      setSocialUrl(settings.socialUrl ?? '');
      setFooterText(settings.footerText ?? '');
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(null);

    let finalUrl = '';
    if (socialPlatform !== 'none') {
      const cleaned = sanitizeHttpUrl(socialUrl);
      if (!cleaned) {
        setUrlError('Enter a valid https:// link for the selected social icon.');
        return;
      }
      finalUrl = cleaned;
    }

    setIsSaving(true);
    try {
      await saveStoreSettings({
        socialPlatform,
        socialUrl: finalUrl,
        footerText: footerText.trim().slice(0, FIELD_LIMITS.footerTextMax),
      });
      setSocialUrl(finalUrl);
      showToast('Store settings saved.', 'success');
    } catch (error) {
      showToast(
        formatFirestoreErrorMessage(error, 'Could not save settings. Check your permissions.'),
        'error',
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-[#08080C]" />;
  }

  return (
    <form onSubmit={(e) => void handleSave(e)} className="page-enter max-w-2xl space-y-5">
      <section className="space-y-4 rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-[#FFFFFF]">Social Icon</h2>
            <p className="mt-1 text-xs text-[#9CA3AF]">Shown in the top bar.</p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000]">
            <SocialIconLink platform={socialPlatform} url={socialUrl || 'https://example.com'} />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="settings-platform" className="block text-xs font-semibold text-[#9CA3AF]">
            Platform
          </label>
          <CustomSelect<SocialPlatform>
            id="settings-platform"
            value={socialPlatform}
            onChange={(next) => {
              setSocialPlatform(next);
              setUrlError(null);
            }}
            options={PLATFORM_OPTIONS}
            ariaLabel="Header social platform"
          />
        </div>

        {socialPlatform !== 'none' && (
          <div className="space-y-1.5">
            <label htmlFor="settings-social-url" className="block text-xs font-semibold text-[#9CA3AF]">
              Profile or Invite Link
            </label>
            <input
              id="settings-social-url"
              type="url"
              value={socialUrl}
              onChange={(e) => {
                setSocialUrl(e.target.value);
                setUrlError(null);
              }}
              placeholder="https://discord.gg/..."
              className="min-h-[44px] w-full rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000] px-3.5 text-sm text-[#FFFFFF] focus:border-[#1D5BFF] focus:outline-none"
            />
            {urlError && <p className="text-xs text-red-400">{urlError}</p>}
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border border-[rgba(255,255,255,0.16)] bg-[#08080C] p-5">
        <div>
          <h2 className="text-base font-bold text-[#FFFFFF]">Footer</h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">Short line at the bottom.</p>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="settings-footer" className="block text-xs font-semibold text-[#9CA3AF]">
            Footer Tagline
          </label>
          <input
            id="settings-footer"
            type="text"
            maxLength={FIELD_LIMITS.footerTextMax}
            value={footerText}
            onChange={(e) => setFooterText(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-[rgba(255,255,255,0.16)] bg-[#000000] px-3.5 text-sm text-[#FFFFFF] focus:border-[#1D5BFF] focus:outline-none"
            placeholder="Personal apps & games crafted by OkEight."
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="accent-btn min-h-[46px] rounded-full px-6 text-sm font-bold disabled:opacity-50"
        >
          {isSaving ? 'Saving...' : 'Save'}
        </button>
      </div>
    </form>
  );
};
