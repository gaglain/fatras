import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { TourEvent } from '@/lib/tourFilter';

export interface FrontShow {
  id: string;
  slug: string | null;
  name: string;
  genre: string | null;
  image: string | null;
  official_photos: string[] | null;
  short_description: string | null;
  is_touring: boolean | null;
}

/** Spectacles actifs du site public. */
export function useFrontShows() {
  return useQuery({
    queryKey: ['front-shows'],
    queryFn: async (): Promise<FrontShow[]> => {
      const { data, error } = await supabase
        .from('centralized_artists')
        .select('id, slug, name, genre, image, official_photos, short_description, is_touring')
        .eq('status', 'active')
        .order('is_touring', { ascending: false })
        .order('name', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    staleTime: 60_000,
  });
}

/** Prochaines dates confirmées (et les options si demandé), avec le spectacle joué. */
export function useFrontEvents({ includeOptions = false }: { includeOptions?: boolean } = {}) {
  return useQuery({
    queryKey: ['front-events', includeOptions],
    queryFn: async (): Promise<TourEvent[]> => {
      const { data, error } = await supabase
        .from('events')
        .select('id, title, start_date, status, city, venue, booking_url, artist_id, artist:centralized_artists(id, name, slug)')
        .in('status', includeOptions ? ['confirmed', 'option'] : ['confirmed'])
        .gte('start_date', new Date().toISOString())
        .order('start_date', { ascending: true })
        .limit(100);
      if (error) throw error;
      return (data || []) as TourEvent[];
    },
    staleTime: 60_000,
  });
}
