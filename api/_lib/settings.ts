import type { SupabaseClient } from '@supabase/supabase-js';

export interface ServerDeliverySettings {
  fee: number;
  freeThreshold: number;
  prepayRecommendThreshold: number;
}

const DEFAULT_DELIVERY: ServerDeliverySettings = {
  fee: 10000,
  freeThreshold: 150000,
  prepayRecommendThreshold: 150000,
};

export async function getDeliverySettings(
  supabase: SupabaseClient,
): Promise<ServerDeliverySettings> {
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'delivery')
      .maybeSingle();

    if (error || !data?.value || typeof data.value !== 'object') {
      return DEFAULT_DELIVERY;
    }

    const val = data.value as Record<string, unknown>;
    return {
      fee:
        typeof val.fee === 'number' && Number.isFinite(val.fee) && val.fee >= 0
          ? val.fee
          : DEFAULT_DELIVERY.fee,
      freeThreshold:
        typeof val.free_threshold === 'number' &&
        Number.isFinite(val.free_threshold) &&
        val.free_threshold >= 0
          ? val.free_threshold
          : DEFAULT_DELIVERY.freeThreshold,
      prepayRecommendThreshold:
        typeof val.prepay_recommend_threshold === 'number' &&
        Number.isFinite(val.prepay_recommend_threshold) &&
        val.prepay_recommend_threshold >= 0
          ? val.prepay_recommend_threshold
          : DEFAULT_DELIVERY.prepayRecommendThreshold,
    };
  } catch {
    return DEFAULT_DELIVERY;
  }
}

export function formatUzs(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;
}
