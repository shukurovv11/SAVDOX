import { ArrowLeft, MapPin, ShoppingBag } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { appConfig } from '../config/appConfig';
import { useCart } from '../hooks/useCart';
import { formatPrice } from '../utils/format';

interface CustomerLayoutProps {
  children: ReactNode;
  title?: string;
  showBack?: boolean;
  hideFloatingCart?: boolean;
}

export function CustomerLayout({
  children,
  title,
  showBack = false,
  hideFloatingCart = false,
}: CustomerLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { totalCount, subtotal } = useCart();

  const shouldShowCartBar =
    !hideFloatingCart &&
    totalCount > 0 &&
    location.pathname !== '/cart' &&
    location.pathname !== '/checkout' &&
    location.pathname !== '/order-success';

  return (
    <div className="min-h-screen flex flex-col">
      <header className="app-safe-header sticky top-0 z-30 border-b app-border bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            {showBack ? (
              <button
                type="button"
                onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
                aria-label="Orqaga"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl app-surface active:scale-95 transition"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <Link
                to="/"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-sm font-black text-white shadow-sm shadow-orange-500/30"
              >
                JG
              </Link>
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Link to="/" className="truncate text-base font-bold tracking-tight">
                  {title || appConfig.brandName}
                </Link>
                {!title && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-orange-500/25 bg-orange-500/12 px-2 py-0.5 text-[10px] font-semibold text-orange-400">
                    <MapPin className="h-2.5 w-2.5" />
                    {appConfig.regionName}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link
            to="/cart"
            aria-label="Savat"
            className="relative flex h-9 items-center gap-1.5 rounded-xl app-surface px-3 text-xs font-semibold active:scale-95 transition"
          >
            <ShoppingBag className="h-4 w-4 text-orange-400" />
            <span>{totalCount > 0 ? totalCount : 'Savat'}</span>
          </Link>
        </div>
      </header>

      <main
        className={`mx-auto w-full max-w-lg flex-1 px-4 pt-3 ${
          shouldShowCartBar ? 'pb-28' : 'pb-10'
        }`}
      >
        {children}
      </main>

      {shouldShowCartBar && (
        <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(1rem+var(--safe-bottom))] pt-2 pointer-events-none">
          <div className="mx-auto max-w-lg pointer-events-auto">
            <Link
              to="/cart"
              className="app-accent-btn flex h-14 w-full items-center justify-between rounded-2xl px-4 shadow-lg shadow-orange-500/25"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 min-w-7 items-center justify-center rounded-lg bg-black/20 px-1.5 text-xs font-bold">
                  {totalCount}
                </span>
                <span className="text-sm font-semibold">Savatga o'tish</span>
              </div>
              <span className="text-sm font-bold">{formatPrice(subtotal)}</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
