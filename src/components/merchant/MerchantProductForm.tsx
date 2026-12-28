import { ImagePlus, Loader2, Save, X } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { createProduct, updateProduct } from '../../services/merchantService';
import { uploadProductImage } from '../../services/storageService';
import type { Product } from '../../types/database';

interface MerchantProductFormProps {
  storeId: string;
  editingProduct: Product | null;
  onSaved: () => Promise<void>;
  onCancelEdit: () => void;
}

export function MerchantProductForm({
  storeId,
  editingProduct,
  onSaved,
  onCancelEdit,
}: MerchantProductFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Umumiy');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [inStock, setInStock] = useState(true);
  const [isCombo, setIsCombo] = useState(false);
  const [sortOrder, setSortOrder] = useState('0');

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name);
      setDescription(editingProduct.description ?? '');
      setPrice(String(editingProduct.price));
      setCategory(editingProduct.category || 'Umumiy');
      setImageUrl(editingProduct.image_url);
      setInStock(editingProduct.in_stock);
      setIsCombo(editingProduct.is_combo);
      setSortOrder(String(editingProduct.sort_order ?? 0));
    } else {
      setName('');
      setDescription('');
      setPrice('');
      setCategory('Umumiy');
      setImageUrl(null);
      setInStock(true);
      setIsCombo(false);
      setSortOrder('0');
    }
    setMessage(null);
    setError(null);
  }, [editingProduct]);

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const publicUrl = await uploadProductImage(file, storeId);
      setImageUrl(publicUrl);
      setMessage("Rasm WebP formatga siqilib yuklandi!");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rasm yuklanmadi.");
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const parsedPrice = Number.parseInt(price.replace(/\D/g, ''), 10);
    if (!name.trim()) {
      setError("Tovar nomini kiriting.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Narxni to'g'ri kiriting (so'mda).");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        store_id: storeId,
        name: name.trim(),
        description: description.trim() || null,
        price: parsedPrice,
        category: category.trim() || 'Umumiy',
        image_url: imageUrl,
        in_stock: inStock,
        is_combo: isCombo,
        sort_order: Number.parseInt(sortOrder, 10) || 0,
      };

      if (editingProduct) {
        await updateProduct(editingProduct.id, payload);
        setMessage("Tovar yangilandi!");
      } else {
        await createProduct(payload);
        setMessage("Yangi tovar qo'shildi!");
        setName('');
        setDescription('');
        setPrice('');
        setImageUrl(null);
        setInStock(true);
        setIsCombo(false);
        setSortOrder('0');
      }
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Saqlashda xatolik yuz berdi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl app-surface p-4 space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold">
          {editingProduct ? 'Tovarni tahrirlash' : "Yangi tovar qo'shish"}
        </h2>
        {editingProduct && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="inline-flex items-center gap-1 rounded-lg app-muted-surface px-2.5 py-1 text-[11px] font-medium"
          >
            <X className="h-3.5 w-3.5" />
            Bekor
          </button>
        )}
      </div>

      {/* Rasm yuklash (avtomatik WebP 800px) */}
      <div>
        <label className="mb-1.5 block text-xs font-medium app-text-muted">
          Tovar rasmi (brauzerda WebP, max 800px ga siqiladi)
        </label>
        <div className="flex items-center gap-3">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border app-border app-muted-surface flex items-center justify-center">
            {imageUrl ? (
              <img src={imageUrl} alt="Tovar" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus className="h-6 w-6 app-text-muted opacity-60" />
            )}
          </div>
          <div className="flex flex-col gap-2">
            <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border app-border app-muted-surface px-3.5 py-2 text-xs font-semibold">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin text-orange-400" />
              ) : (
                <ImagePlus className="h-4 w-4 text-orange-400" />
              )}
              <span>{uploading ? 'Yuklanmoqda...' : 'Rasm tanlash'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                disabled={uploading}
                className="hidden"
              />
            </label>
            {imageUrl && (
              <button
                type="button"
                onClick={() => setImageUrl(null)}
                className="text-left text-[11px] text-rose-400"
              >
                Rasmni olib tashlash
              </button>
            )}
          </div>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium app-text-muted">Nomi *</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Masalan: Issiq lavash"
          className="h-11 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium app-text-muted">
            Narxi (so'm) *
          </label>
          <input
            type="number"
            required
            min={0}
            step={500}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="32000"
            className="h-11 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium app-text-muted">Kategoriya</label>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Lavash / Non / Choy"
            className="h-11 w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 text-sm outline-none focus:border-orange-500"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium app-text-muted">Qisqa tavsif</label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Tarkibi, og'irligi yoki dona soni..."
          className="w-full rounded-xl border app-border bg-[var(--bg-secondary)] px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 resize-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-1">
        <label className="flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => setInStock(e.target.checked)}
            className="h-4 w-4 accent-orange-500"
          />
          <span>Sotuvda bor</span>
        </label>

        <label className="flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={isCombo}
            onChange={(e) => setIsCombo(e.target.checked)}
            className="h-4 w-4 accent-orange-500"
          />
          <span>Qishki komplekt</span>
        </label>

        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-[11px] app-text-muted">Tartib:</span>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            className="h-8 w-16 rounded-lg border app-border bg-[var(--bg-secondary)] px-2 text-xs outline-none"
          />
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
          {error}
        </p>
      )}
      {message && (
        <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={saving || uploading}
        className="app-accent-btn flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        <span>{editingProduct ? "O'zgarishlarni saqlash" : "Tovarni qo'shish"}</span>
      </button>
    </form>
  );
}
