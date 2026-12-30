import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

function cleanEnv(raw: string | undefined): string {
  return (raw || '').trim().replace(/^["']|["']$/g, '');
}

/**
 * FAQAT server (/api/*) muhitida ishlatiladi!
 * SUPABASE_SERVICE_ROLE_KEY hech qachon frontend kodiga kirmaydi.
 * Eski JWT service_role va yangi `sb_secret_...` kalitlarining ikkalasini ham qo'llaydi.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = cleanEnv(process.env.SUPABASE_URL) || cleanEnv(process.env.VITE_SUPABASE_URL);
  const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!url || !serviceRoleKey) {
    const missing = [
      !url ? 'SUPABASE_URL' : null,
      !serviceRoleKey ? 'SUPABASE_SERVICE_ROLE_KEY' : null,
    ]
      .filter(Boolean)
      .join(', ');
    throw new Error(`Server muhitida ${missing} o'rnatilmagan.`);
  }

  const isNewSecretKey = serviceRoleKey.startsWith('sb_secret_');

  cachedClient = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    ...(isNewSecretKey
      ? {
          global: {
            headers: {
              apikey: serviceRoleKey,
            },
          },
        }
      : {}),
  });

  return cachedClient;
}
