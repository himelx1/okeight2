import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { fetchPublicApps, fetchStoreSettings } from '../lib/firebase';
import { DEFAULT_STORE_SETTINGS } from '../lib/validation';
import type { AppItem, StoreSettings } from '../types/app';

interface StoreContextValue {
  items: AppItem[];
  settings: StoreSettings;
  isLoading: boolean;
  errorTitle: string | null;
  errorDescription: string | null;
  refreshCatalog: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<AppItem[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [errorTitle, setErrorTitle] = useState<string | null>(null);
  const [errorDescription, setErrorDescription] = useState<string | null>(null);

  const refreshCatalog = useCallback(async () => {
    setIsLoading(true);
    setErrorTitle(null);
    setErrorDescription(null);

    try {
      const [catalogResult, settingsResult] = await Promise.all([
        fetchPublicApps(),
        fetchStoreSettings(),
      ]);

      setSettings(settingsResult);

      if (catalogResult.formatError) {
        setItems([]);
        setErrorTitle('Format mismatch');
        setErrorDescription('The catalog response could not be parsed safely.');
        return;
      }

      setItems(catalogResult.items);
    } catch {
      setItems([]);
      setErrorTitle('No data found');
      setErrorDescription('Unable to load the catalog right now.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  return (
    <StoreContext.Provider
      value={{
        items,
        settings,
        isLoading,
        errorTitle,
        errorDescription,
        refreshCatalog,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
