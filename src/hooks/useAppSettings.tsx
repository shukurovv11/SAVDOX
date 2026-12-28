import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { fetchAppSettings, getDefaultSettings } from '../services/catalogService';
import type { EffectiveSettings } from '../types/database';
import { isWithinWorkingHours } from '../utils/time';

interface AppSettingsContextValue {
  settings: EffectiveSettings;
  isOpenNow: boolean;
  refreshSettings: () => Promise<void>;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<EffectiveSettings>(() => getDefaultSettings());
  const [isOpenNow, setIsOpenNow] = useState<boolean>(() =>
    isWithinWorkingHours(settings.openTime, settings.closeTime),
  );

  const refreshSettings = useCallback(async () => {
    const next = await fetchAppSettings();
    setSettings(next);
    setIsOpenNow(isWithinWorkingHours(next.openTime, next.closeTime));
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  useEffect(() => {
    setIsOpenNow(isWithinWorkingHours(settings.openTime, settings.closeTime));
    const timer = window.setInterval(() => {
      setIsOpenNow(isWithinWorkingHours(settings.openTime, settings.closeTime));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [settings.openTime, settings.closeTime]);

  return (
    <AppSettingsContext.Provider value={{ settings, isOpenNow, refreshSettings }}>
      {children}
    </AppSettingsContext.Provider>
  );
}

export function useAppSettings(): AppSettingsContextValue {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings faqat AppSettingsProvider ichida ishlatiladi.');
  }
  return ctx;
}
