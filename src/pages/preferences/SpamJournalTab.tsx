import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { RefreshCw, Trash2, ChevronDown, ChevronLeft, ChevronRight, Mail } from 'lucide-react';
import { toast } from 'sonner';

const PAGE_SIZE = 25;
const SOURCES: Record<string, string> = { booking: 'Demande de réservation', contact: 'Message de contact', form: 'Formulaire' };
export const SPAM_REASONS: Record<string, string> = {
  links: '3 liens ou plus dans le texte',
  markup: 'Code de lien publicitaire dans le texte',
  keywords: 'Mot typique de publicité indésirable',
  script: 'Texte surtout écrit dans un autre alphabet',
  too_fast: 'Envoyé en moins de 2,5 secondes',
  trap: 'Champ invisible rempli',
  trap_empty: 'Champ invisible rempli et formulaire presque vide',
};

export function SpamJournalTab() {
  const [params, setParams] = useSearchParams();
  const source = params.get('origine') ?? 'all';
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1);
  const [open, setOpen] = useState<string | null>(null);
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const setParam = (changes: Record<string, string | null>) => setParams(prev => {
    const next = new URLSearchParams(prev);
    Object.entries(changes).forEach(([k, v]) => (v === null ? next.delete(k) : next.set(k, v)));
    return next;
  }, { replace: true });

  const query = useQuery({
    queryKey: ['spam-journal', source, page],
    queryFn: async () => {
      let q = supabase.from('spam_rejections').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
      if (source !== 'all') q = q.eq('source', source);
      const { data, error, count } = await q;
      if (error) throw error;
      return { rows: data ?? [], count: count ?? 0 };
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from('spam_rejections').delete().eq('id', id); if (error) throw error; },
    onSuccess: () => { toast.success('Entrée supprimée'); void queryClient.invalidateQueries({ queryKey: ['spam-journal'] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const rows = query.data?.rows ?? [];
  const pages = Math.max(1, Math.ceil((query.data?.count ?? 0) / PAGE_SIZE));

  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-xl font-semibold">Journal antispam</h2>
        <p className="mt-1 text-sm text-muted-foreground">Demandes et messages du site écartés par le filtre. Rien n'a été envoyé à l'équipe pour ces entrées ; elles sont gardées 90 jours.</p>
      </div>
      <Button variant="outline" size="icon" aria-label="Actualiser le journal" onClick={() => void query.refetch()} disabled={query.isFetching}><RefreshCw className={`h-4 w-4 ${query.isFetching ? 'animate-spin' : ''}`} /></Button>
    </div>
    <Tabs value={source} onValueChange={v => setParam({ origine: v === 'all' ? null : v, page: null })}>
      <TabsList className="flex h-auto flex-wrap justify-start">
        <TabsTrigger value="all">Tout</TabsTrigger>
        <TabsTrigger value="booking">Réservations</TabsTrigger>
        <TabsTrigger value="contact">Contact</TabsTrigger>
        <TabsTrigger value="form">Formulaires</TabsTrigger>
      </TabsList>
    </Tabs>
    {query.error && <p role="alert" className="break-words text-sm text-destructive">{(query.error as Error).message}</p>}
    {query.isLoading && <p className="text-sm text-muted-foreground">Chargement du journal…</p>}
    {!query.isLoading && !query.error && rows.length === 0 && <p className="py-6 text-sm text-muted-foreground">Aucun rejet enregistré.</p>}
    <div className="divide-y divide-border border-y border-border">
      {rows.map(row => {
        const expanded = open === row.id;
        return <article key={row.id} className="py-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <button type="button" className="min-w-0 flex-1 text-left" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : row.id)}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">{SOURCES[row.source] ?? row.source}</span>
                {row.reasons.map(r => <Badge key={r} variant="destructive">{SPAM_REASONS[r] ?? r}</Badge>)}
              </div>
              <p className="mt-1 break-words text-sm text-muted-foreground">
                {new Date(row.created_at).toLocaleString('fr-FR')} · {[row.sender_name, row.sender_email].filter(Boolean).join(' · ') || 'Expéditeur non indiqué'}
              </p>
              {!expanded && <p className="mt-1 line-clamp-2 break-words text-sm">{row.content || 'Aucun texte'}</p>}
            </button>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" size="icon" aria-label={expanded ? 'Replier le texte' : 'Voir tout le texte'} onClick={() => setOpen(expanded ? null : row.id)}><ChevronDown className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} /></Button>
              <Button variant="outline" size="icon" aria-label="Supprimer cette entrée" disabled={remove.isPending} onClick={async () => { if (await confirm({ title: 'Supprimer cette entrée ?', description: 'Elle sera retirée définitivement du journal.', confirmText: 'Supprimer' })) remove.mutate(row.id); }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
          {expanded && <div className="mt-3 space-y-3">
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 font-sans text-sm">{row.content || 'Aucun texte'}</pre>
            {row.sender_email && <Button variant="outline" asChild><a href={`mailto:${row.sender_email}`}><Mail className="mr-2 h-4 w-4" />Répondre à {row.sender_email}</a></Button>}
          </div>}
        </article>;
      })}
    </div>
    <div className="flex items-center justify-between gap-2">
      <Button variant="outline" disabled={page <= 1 || query.isFetching} onClick={() => setParam({ page: page - 1 <= 1 ? null : String(page - 1) })}><ChevronLeft className="mr-1 h-4 w-4" />Précédent</Button>
      <span className="text-sm text-muted-foreground">Page {page} sur {pages} · {query.data?.count ?? 0} rejets</span>
      <Button variant="outline" disabled={page >= pages || query.isFetching} onClick={() => setParam({ page: String(page + 1) })}>Suivant<ChevronRight className="ml-1 h-4 w-4" /></Button>
    </div>
  </section>;
}
