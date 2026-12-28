import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Info,
  Loader2,
  MapPin,
  Navigation,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CustomerLayout } from '../components/CustomerLayout';
import { OpenStatusBanner } from '../components/OpenStatusBanner';
import { appConfig } from '../config/appConfig';
import { useAppSettings } from '../hooks/useAppSettings';
import { useCart } from '../hooks/useCart';
import { useTelegram } from '../hooks/useTelegram';
import { submitOrder } from '../services/orderService';
import type { PaymentMethod } from '../types/database';
import {
  calculateDeliveryFee,
  formatPrice,
  isValidUzPhone,
  normalizeUzPhone,
  paymentMethodLabels,
} from '../utils/format';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { settings } = useAppSettings();
  const { items, subtotal, clearCart } = useCart();
  const { user, hapticNotify } = useTelegram();

  const [customerName, setCustomerName] = useState(
    [user?.first_name, user?.last_name].filter(Boolean).join(' ') || '',
  );
  const [customerPhone, setCustomerPhone] = useState('+998 ');
  const [landmark, setLandmark] = useState('');
  const [addressText, setAddressText] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deliveryFee = calculateDeliveryFee(
    subtotal,
    settings.deliveryFee,
    settings.freeThreshold,
  );
  const total = subtotal + deliveryFee;
  const shouldRecommendPrepay = subtotal > settings.prepayRecommendThreshold;

  const handleGetLocation = () => {
    setGeoMessage(null);
    if (!navigator.geolocation) {
      setGeoMessage("Qurilmangiz geolokatsiyani qo'llab-quvvatlamaydi.");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(6)));
        setLng(Number(pos.coords.longitude.toFixed(6)));
        setGeoMessage('Geolokatsiya muvaffaqiyatli biriktirildi!');
        setGeoLoading(false);
        hapticNotify('success');
      },
      () => {
        setGeoMessage("Joylashuvni olib bo'lmadi. Iltimos, mo'ljalni aniq yozing.");
        setGeoLoading(false);
        hapticNotify('warning');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Savatingiz bo'sh.");
      return;
    }
    if (customerName.trim().length < 2) {
      setError('Iltimos, ismingizni kiriting.');
      return;
    }
    if (!isValidUzPhone(customerPhone)) {
      setError("Telefon raqamni +998 90 123 45 67 ko'rinishida kiriting.");
      return;
    }
    if (landmark.trim().length < 3) {
      setError("Mo'ljalni majburiy kiriting (masalan: 5-maktab yonida, ko'k darvoza).");
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitOrder({
        customerName: customerName.trim(),
        customerPhone: normalizeUzPhone(customerPhone),
        telegramId: user?.id ?? null,
        addressText: addressText.trim(),
        landmark: landmark.trim(),
        lat,
        lng,
        paymentMethod,
        note: note.trim(),
        items: items.map((item) => ({ productId: item.productId, qty: item.qty })),
      });

      try {
        sessionStorage.setItem(appConfig.lastOrderStorageKey, JSON.stringify(response));
      } catch {
        // sessionStorage cheklovi bo'lsa state orqali uzatiladi
      }
      clearCart();
      hapticNotify('success');
      navigate('/order-success', { state: { order: response }, replace: true });
    } catch (err) {
      hapticNotify('error');
      setError(
        err instanceof Error
          ? err.message
          : "Buyurtmani yuborib bo'lmadi. Qayta urinib ko'ring.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <CustomerLayout showBack title="Buyurtma" hideFloatingCart>
        <div className="mt-10 rounded-3xl app-surface p-8 text-center">
          <p className="text-sm font-semibold">Buyurtma berish uchun savatda tovar yo'q.</p>
          <Link
            to="/"
            className="app-accent-btn mt-4 inline-flex h-10 items-center justify-center rounded-xl px-5 text-xs font-semibold"
          >
            Bosh sahifaga qaytish
          </Link>
        </div>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout showBack title="Buyurtmani tasdiqlash" hideFloatingCart>
      <form onSubmit={handleSubmit} className="space-y-4 pb-8 animate-fade-in-up">
        <OpenStatusBanner />

        {/* Mijoz ma'lumotlari */}
        <section className="rounded-3xl app-surface p-4 space-y-3.5">
          <h2 className="text-sm font-bold">Bog'lanish va manzil</h2>

          <div>
            <label className="mb-1 block text-xs font-medium app-text-muted">
              Ismingiz *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Masalan: Azizbek"
              className="h-11 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium app-text-muted">
              Telefon raqam (+998) *
            </label>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="+998 90 123 45 67"
              className="h-11 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-orange-400">
              Mo'ljal (majburiy) *
            </label>
            <input
              type="text"
              required
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Masalan: 1-maktab yonida, ko'k darvozali uy"
              className="h-11 w-full rounded-xl border border-orange-500/40 bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium app-text-muted">
              Qo'shimcha manzil (mahalla, ko'cha, uy raqami)
            </label>
            <input
              type="text"
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              placeholder="Masalan: Navoiy MFY, 14-uy"
              className="h-11 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
            />
          </div>

          {/* Geolokatsiya */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={handleGetLocation}
              disabled={geoLoading}
              className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition active:scale-[0.98] ${
                lat !== null && lng !== null
                  ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-400'
                  : 'app-border app-muted-surface'
              }`}
            >
              {geoLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : lat !== null && lng !== null ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Navigation className="h-4 w-4 text-orange-400" />
              )}
              <span>
                {geoLoading
                  ? 'Joylashuv aniqlanmoqda...'
                  : lat !== null && lng !== null
                    ? 'Geolokatsiya biriktirildi'
                    : 'Geolokatsiya yuborish (ixtiyoriy)'}
              </span>
            </button>
            {geoMessage && (
              <p className="flex items-center gap-1 text-[11px] app-text-muted">
                <MapPin className="h-3 w-3 shrink-0" />
                <span>{geoMessage}</span>
              </p>
            )}
          </div>
        </section>

        {/* To'lov usuli */}
        <section className="rounded-3xl app-surface p-4 space-y-2.5">
          <h2 className="text-sm font-bold">To'lov usuli</h2>

          {shouldRecommendPrepay && (
            <div className="flex items-start gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Buyurtma {formatPrice(settings.prepayRecommendThreshold)} dan oshgani uchun{' '}
                <strong>oldindan kartaga o'tkazma</strong> qilishingizni tavsiya qilamiz.
              </span>
            </div>
          )}

          {(
            [
              {
                id: 'cash',
                icon: Banknote,
                desc: "Kuryer yetkazib berganda naqd to'laysiz",
              },
              {
                id: 'card_on_delivery',
                icon: CreditCard,
                desc: "Eshik oldida kartadan kartaga o'tkazasiz",
              },
              {
                id: 'card_prepay',
                icon: CreditCard,
                desc: "Buyurtmadan keyin kartaga oldindan o'tkazma",
              },
            ] as const
          ).map((option) => {
            const Icon = option.icon;
            const selected = paymentMethod === option.id;
            return (
              <label
                key={option.id}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition ${
                  selected
                    ? 'border-orange-500 bg-orange-500/10'
                    : 'app-border bg-[var(--bg-secondary)]/60'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={selected}
                  onChange={() => setPaymentMethod(option.id)}
                  className="mt-1 accent-orange-500"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Icon className="h-3.5 w-3.5 text-orange-400" />
                    <span>{paymentMethodLabels[option.id]}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] app-text-muted">{option.desc}</p>
                </div>
              </label>
            );
          })}

          {paymentMethod === 'card_prepay' && (
            <div className="rounded-2xl border border-sky-500/25 bg-sky-500/10 p-3 text-xs text-sky-200">
              <p className="font-semibold">Karta: {settings.cardNumber}</p>
              <p className="mt-0.5 opacity-90">{settings.cardHolder}</p>
              <p className="mt-1 text-[11px] opacity-80">{settings.paymentNote}</p>
            </div>
          )}
        </section>

        {/* Izoh */}
        <section className="rounded-3xl app-surface p-4">
          <label className="mb-1.5 block text-xs font-medium app-text-muted">
            Izoh (ixtiyoriy)
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Masalan: achchiqsiz bo'lsin, eshikni taqillating..."
            className="w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 resize-none"
          />
        </section>

        {/* Xulosa */}
        <section className="rounded-3xl app-surface p-4 space-y-1.5 text-xs">
          <div className="flex justify-between app-text-muted">
            <span>Tovarlar ({items.reduce((s, i) => s + i.qty, 0)} dona)</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between app-text-muted">
            <span>Yetkazib berish</span>
            <span className={deliveryFee === 0 ? 'font-semibold text-emerald-400' : ''}>
              {deliveryFee === 0 ? 'Bepul' : formatPrice(deliveryFee)}
            </span>
          </div>
          <div className="border-t app-border pt-2 flex justify-between text-base font-extrabold">
            <span>Jami to'lov</span>
            <span>{formatPrice(total)}</span>
          </div>
        </section>

        {error && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="app-accent-btn flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-sm font-bold shadow-lg shadow-orange-500/25"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>
            {submitting
              ? 'Yuborilmoqda...'
              : `Buyurtma berish • ${formatPrice(total)}`}
          </span>
        </button>
      </form>
    </CustomerLayout>
  );
}
