import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ONE_PAGE_KEY, OnePageSettings, parseOnePageSettings } from '@/lib/onePageSettings';

const QUERY_KEY = ['website-onepage-settings'];

async function fetchRow() {
  const { data, error } = await supabase
    .from('app_settings')
    .select('id, setting_value')
    .eq('setting_key', ONE_PAGE_KEY)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Réglages de la page unique : un seul enregistrement pour tout le site. */
export function useOnePageSettings() {
  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const row = await fetchRow();
      return { rowId: row?.id ?? null, settings: parseOnePageSettings(row?.setting_value) };
    },
    staleTime: 60_000,
  });
  return { ...query, settings: parseOnePageSettings(query.data?.settings) };
}

export function useSaveOnePageSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (settings: OnePageSettings) => {
      const value = JSON.stringify(settings);
      const existing = await fetchRow();
      if (existing?.id) {
        const { data, error } = await supabase
          .from('app_settings')
          .update({ setting_value: value, updated_at: new Date().toISOString() })
          .eq('id', existing.id)
          .select('id');
        if (error) throw error;
        if (!data?.length) throw new Error('Seul un administrateur peut modifier ces réglages.');
        return;
      }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user) throw new Error('Vous devez être connecté pour enregistrer.');
      const { error } = await supabase
        .from('app_settings')
        .insert({ user_id: auth.user.id, setting_key: ONE_PAGE_KEY, setting_value: value });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
  });
}
