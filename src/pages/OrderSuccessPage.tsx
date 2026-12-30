import { CheckCircle2, Home, MessageCircle, PhoneCall } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { CustomerLayout } from '../components/CustomerLayout';
import { appConfig } from '../config/appConfig';
import { useTelegram } from '../hooks/useTelegram';
import type { CreateOrderResponse } from '../types/database';
import { formatPhoneDisplay, formatPrice, paymentMethodLabels } from '../utils/format';

export function OrderSuccessPage() {
  const location = useLocation();
  const { openTelegramLink } = useTelegram();

  let order = (location.state as { order?: CreateOrderResponse } | null)?.order ?? null;
  if (!order) {
    try {
      const saved = sessionStorage.getItem(appConfig.lastOrderStorageKey);
      if (saved) order = JSON.parse(saved) as CreateOrderResponse;
    } catch {
      order = null;
    }
  }

  if (!order) {
    return (
      <CustomerLayout title="Buyurtma holati" hideFloatingCart>
        <div className="mt-10 rounded-3xl app-surface p-8 text-center">
          <p className="text-sm font-semibold">Faol buyurtma ma'lumoti topilmadi.</p>
          <Link
            to="/"
            className="app-accent-btn mt-4 inline-flex h-11 items-center gap-2 rounded-2xl px-6 text-sm font-semibold"
          >
            <Home className="h-4 w-4" />
            Bosh sahifaga
          </Link>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout title="Buyurtma qabul qilindi" hideFloatingCart>
      <div className="space-y-4 py-4 animate-fade-in-up">
        <div className="rounded-3xl app-surface p-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-3 text-xl font-extrabold">Rahmat, {order.customerName}!</h1>
          <p className="mt-1 text-xs app-text-muted">
            Buyurtmangiz muvaffaqiyatli qabul qilindi. Tez orada siz bilan bog'lanamiz.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-2xl border border-orange-500/30 bg-orange-500/12 px-4 py-2 text-sm font-extrabold text-orange-400">
            <span>Buyurtma raqami:</span>
            <span>#{order.orderNumber}</span>
          </div>
        </div>

        {/* Qisqa chek */}
        <section className="rounded-3xl app-surface p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b app-border pb-2">
            <span className="font-bold text-sm">Qisqa chek</span>
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-400">
              Holat: Yangi
            </span>
          </div>

          <div className="space-y-1.5">
            {order.items.map((item, idx) => (
              <div key={`${item.productName}-${idx}`} className="flex justify-between gap-3">
                <span className="min-w-0">
                  {item.productName} <span className="app-text-muted">× {item.qty}</span>
                  <span className="block text-[10px] app-text-muted">{item.storeName}</span>
                </span>
                <span className="shrink-0 font-semibold">
                  {formatPrice(item.unitPrice * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t app-border pt-2 space-y-1">
            <div className="flex justify-between app-text-muted">
              <span>Tovarlar jami</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between app-text-muted">
              <span>Yetkazib berish</span>
              <span>
                {order.deliveryFee === 0 ? 'Bepul' : formatPrice(order.deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold pt-1">
              <span>Jami</span>
              <span>{formatPrice(order.total)}</span>
            </div>
          </div>

          <div className="border-t app-border pt-2 space-y-1 app-text-muted">
            <p>
              <strong className="text-[var(--text)]">Telefon:</strong>{' '}
              {formatPhoneDisplay(order.customerPhone)}
            </p>
            <p>
              <strong className="text-[var(--text)]">Mo'ljal:</strong> {order.landmark}
            </p>
            <p>
              <strong className="text-[var(--text)]">To'lov:</strong>{' '}
              {paymentMethodLabels[order.paymentMethod]}
            </p>
          </div>
        </section>

        {/* Telegram xabarnoma ogohlantirishi (agar bazaga saqlanib, xabar ketmagan bo'lsa) */}
        {order.telegramWarning && (
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/12 p-3.5 text-xs text-amber-300">
            <p className="font-semibold">
              Buyurtma bazada saqlandi (#{order.orderNumber})
            </p>
            <p className="mt-1 opacity-90">
              Lekin admin Telegram xabarnomasida ogohlantirish: {order.telegramWarning}
            </p>
          </div>
        )}

        {/* Eslatma */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-sky-500/25 bg-sky-500/10 p-3.5 text-xs text-sky-200">
          <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
          <p>
            Operatorimiz buyurtma holatini tasdiqlash uchun qo'ng'iroq qilishi mumkin. Telefoningizni yoningizda tuting.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => openTelegramLink(appConfig.operatorTelegramUrl)}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 px-4 text-xs font-bold text-white"
          >
            <MessageCircle className="h-4 w-4" />
            Operatorga yozish
          </button>

          <Link
            to="/"
            className="app-accent-btn flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold"
          >
            <Home className="h-4 w-4" />
            Bosh sahifaga qaytish
          </Link>
        </div>
      </div>
    </CustomerLayout>
  );
}
