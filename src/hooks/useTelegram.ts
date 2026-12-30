import { useCallback, useEffect, useState } from 'react';

interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

interface TelegramWebAppSafeArea {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

interface TelegramWebAppInstance {
  initData?: string;
  initDataUnsafe?: {
    user?: TelegramUser;
  };
  colorScheme?: 'light' | 'dark';
  themeParams?: Record<string, string | undefined>;
  safeAreaInset?: TelegramWebAppSafeArea;
  contentSafeAreaInset?: TelegramWebAppSafeArea;
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy') => void;
    notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
  };
  onEvent?: (eventType: string, callback: () => void) => void;
  offEvent?: (eventType: string, callback: () => void) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

function applyThemeVars(tg: TelegramWebAppInstance | undefined): void {
  if (!tg?.themeParams) return;
  const root = document.documentElement;
  const mapping: Array<[string, string | undefined]> = [
    ['--tg-theme-bg-color', tg.themeParams.bg_color],
    ['--tg-theme-secondary-bg-color', tg.themeParams.secondary_bg_color],
    ['--tg-theme-section-bg-color', tg.themeParams.section_bg_color],
    ['--tg-theme-text-color', tg.themeParams.text_color],
    ['--tg-theme-hint-color', tg.themeParams.hint_color],
    ['--tg-theme-button-color', tg.themeParams.button_color],
    ['--tg-theme-button-text-color', tg.themeParams.button_text_color],
    ['--tg-theme-section-separator-color', tg.themeParams.section_separator_color],
  ];

  for (const [cssVar, value] of mapping) {
    if (value) {
      root.style.setProperty(cssVar, value);
    }
  }
}

function applySafeAreaVars(tg: TelegramWebAppInstance | undefined): void {
  if (!tg) return;
  const root = document.documentElement;
  if (typeof tg.safeAreaInset?.top === 'number') {
    root.style.setProperty('--tg-safe-area-inset-top', `${Math.max(0, tg.safeAreaInset.top)}px`);
  }
  if (typeof tg.safeAreaInset?.bottom === 'number') {
    root.style.setProperty(
      '--tg-safe-area-inset-bottom',
      `${Math.max(0, tg.safeAreaInset.bottom)}px`,
    );
  }
  if (typeof tg.contentSafeAreaInset?.top === 'number') {
    root.style.setProperty(
      '--tg-content-safe-area-inset-top',
      `${Math.max(0, tg.contentSafeAreaInset.top)}px`,
    );
  }
  if (typeof tg.contentSafeAreaInset?.bottom === 'number') {
    root.style.setProperty(
      '--tg-content-safe-area-inset-bottom',
      `${Math.max(0, tg.contentSafeAreaInset.bottom)}px`,
    );
  }
}

export function useTelegram() {
  const [tg, setTg] = useState<TelegramWebAppInstance | undefined>(() =>
    typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined,
  );
  const [colorScheme, setColorScheme] = useState<'light' | 'dark'>(() => {
    const scheme = typeof window !== 'undefined' ? window.Telegram?.WebApp?.colorScheme : undefined;
    if (scheme === 'light' || scheme === 'dark') return scheme;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
    return 'dark';
  });

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (!webApp) return;

    setTg(webApp);
    try {
      webApp.ready?.();
      webApp.expand?.();
      applyThemeVars(webApp);
      applySafeAreaVars(webApp);
      if (webApp.themeParams?.bg_color) {
        webApp.setBackgroundColor?.(webApp.themeParams.bg_color);
        webApp.setHeaderColor?.(webApp.themeParams.bg_color);
      }
    } catch {
      // Oddiy brauzer yoki eski Telegram versiyada jim o'tish
    }

    const handleThemeChanged = () => {
      applyThemeVars(webApp);
      if (webApp.colorScheme === 'light' || webApp.colorScheme === 'dark') {
        setColorScheme(webApp.colorScheme);
      }
    };

    const handleSafeAreaChanged = () => {
      applySafeAreaVars(webApp);
    };

    webApp.onEvent?.('themeChanged', handleThemeChanged);
    webApp.onEvent?.('safeAreaChanged', handleSafeAreaChanged);
    webApp.onEvent?.('contentSafeAreaChanged', handleSafeAreaChanged);
    return () => {
      webApp.offEvent?.('themeChanged', handleThemeChanged);
      webApp.offEvent?.('safeAreaChanged', handleSafeAreaChanged);
      webApp.offEvent?.('contentSafeAreaChanged', handleSafeAreaChanged);
    };
  }, []);

  const hapticImpact = useCallback(
    (style: 'light' | 'medium' | 'heavy' = 'light') => {
      try {
        tg?.HapticFeedback?.impactOccurred?.(style);
      } catch {
        // Fallback: no-op
      }
    },
    [tg],
  );

  const hapticNotify = useCallback(
    (type: 'error' | 'success' | 'warning') => {
      try {
        tg?.HapticFeedback?.notificationOccurred?.(type);
      } catch {
        // Fallback: no-op
      }
    },
    [tg],
  );

  const openTelegramLink = useCallback(
    (url: string) => {
      if (tg?.openTelegramLink && url.startsWith('https://t.me/')) {
        tg.openTelegramLink(url);
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    [tg],
  );

  const initData = tg?.initData ?? '';
  const user = tg?.initDataUnsafe?.user ?? null;
  const isTelegramMiniApp = Boolean(initData);

  return {
    tg,
    initData,
    user,
    colorScheme,
    isTelegramMiniApp,
    hapticImpact,
    hapticNotify,
    openTelegramLink,
  };
}
