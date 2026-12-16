import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface SharedAnswer { name: string; answers: Record<string, any> }

const isUuid = (v?: string) => !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

/** Other participants' date votes and timed comments, for people who have the form link. */
export const useSharedAnswers = (formId: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: ['form-shared-answers', formId],
    enabled: enabled && isUuid(formId),
    staleTime: 30_000,
    queryFn: async (): Promise<SharedAnswer[]> => {
      const { data, error } = await (supabase as any).rpc('get_form_shared_answers', { p_form_id: formId });
      if (error) throw error;
      return (data || []).map((row: any, i: number) => ({
        name: row.respondent || `Participant ${i + 1}`,
        answers: (row.answers as Record<string, any>) || {},
      }));
    },
  });
