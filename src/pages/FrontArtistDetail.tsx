import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { SEOHead } from '@/components/SEOHead';
import { sanitizeHtml } from '@/lib/sanitize';
import { ShowBookingRequestDialog } from '@/components/front/ShowBookingRequestDialog';
import { 
  Mail, 
  Phone, 
  Globe, 
  Facebook, 
  Instagram, 
  Twitter, 
  Youtube,
  Music,
  FileText,
  Video,
  Download,
  ArrowLeft,
  ArrowUpRight,
  Image as ImageIcon
} from 'lucide-react';

const TABS = [
  { value: 'about', label: 'À propos' },
  { value: 'media', label: 'Médias' },
  { value: 'documents', label: 'Documents' },
  { value: 'tour', label: 'Tournée' },
];

export const FrontArtistDetail: React.FC = () => {
  const { id: slugOrId } = useParams();
  const navigate = useNavigate();
  const [artist, setArtist] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tourDates, setTourDates] = useState<any[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    loadArtistData();
  }, [slugOrId]);

  const loadArtistData = async () => {
    setLoading(true);
    try {
      // D'abord essayer par slug, puis par id si c'est un UUID
      let artistData = null;
      let artistError = null;
      
      // Essayer par slug
      const { data: bySlug, error: slugError } = await supabase
        .from('centralized_artists')
        .select('*')
        .eq('slug', slugOrId)
        .single();
      
      if (bySlug) {
        artistData = bySlug;
      } else {
        // Fallback par ID (pour les anciens liens)
        const { data: byId, error: idError } = await supabase
          .from('centralized_artists')
          .select('*')
          .eq('id', slugOrId)
          .single();
        artistData = byId;
        artistError = idError;
      }

      if (!artistData) throw artistError || new Error('Artist not found');
      setArtist(artistData);

      // Charger les dates de tournée
      const { data: eventsData } = await supabase
        .from('events')
        .select('*')
        .eq('artist_id', artistData.id)
        .in('status', ['confirmed', 'option'])
        .order('start_date', { ascending: true });

      setTourDates(eventsData || []);
    } catch {
      // Silent error - artist not found
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-lg text-muted-foreground">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Spectacle non trouvé</h2>
          <Button onClick={() => navigate('/artistes')}>
            Retour aux spectacles
          </Button>
        </div>
      </div>
    );
  }

  // Générer une description SEO enrichie
  const seoDescription = artist.short_description || artist.bio 
    ? `${artist.name} - ${artist.short_description || artist.bio}. Spectacle de rue musical, concert-théâtre participatif pour festivals et arts de la rue.`
    : `${artist.name} - Spectacle de rue musical par la compagnie Fatras. Concert-théâtre participatif et spectacle interactif pour festivals et événements.`;

  const seoKeywords = `${artist.name}, spectacle de rue musical, spectacle musical de rue, concert théâtre, théâtre de rue musical, spectacle participatif, spectacle interactif public, spectacle arts de la rue, Fatras`;

  const tab = TABS.some((x) => x.value === searchParams.get('onglet')) ? searchParams.get('onglet')! : 'about';
  const setTab = (value: string) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === 'about') next.delete('onglet'); else next.set('onglet', value);
      return next;
    }, { replace: true });

  const links = [
    artist.contact_email && { href: `mailto:${artist.contact_email}`, label: 'Email', icon: Mail },
    artist.contact_phone && { href: `tel:${artist.contact_phone}`, label: 'Téléphone', icon: Phone },
    artist.website && { href: artist.website, label: 'Site web', icon: Globe, external: true },
    artist.facebook && { href: artist.facebook, label: 'Facebook', icon: Facebook, external: true },
    artist.instagram && { href: artist.instagram, label: 'Instagram', icon: Instagram, external: true },
    artist.twitter && { href: artist.twitter, label: 'Twitter', icon: Twitter, external: true },
    artist.youtube && { href: artist.youtube, label: 'YouTube', icon: Youtube, external: true },
  ].filter(Boolean) as { href: string; label: string; icon: React.ElementType; external?: boolean }[];

  const documents = [
    { url: artist.tech_sheet_pdf_url, label: 'Fiche technique' },
    { url: artist.presentation_pdf_url, label: 'Dossier de présentation' },
    { url: artist.press_kit_url, label: 'Dossier de presse' },
  ].filter((d) => d.url);

  const photos: string[] = artist.official_photos || [];
  const sectionTitle = 'flex items-center gap-2 text-2xl mb-5';

  return (
    <>
      <SEOHead 
        title={`${artist.name} - Spectacle de Rue Musical | Fatras`}
        description={seoDescription}
        keywords={seoKeywords}
        url={`https://fatras.net/artistes/${artist.slug || artist.id}`}
      />

      <article>
        {/* En-tête */}
        <header className="grid lg:grid-cols-2">
          <div className="flex flex-col justify-between gap-10 px-4 py-10 md:px-10 md:py-16">
            <Link to="/artistes" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground hover:text-primary">
              <ArrowLeft className="h-4 w-4" />Tous les spectacles
            </Link>

            <div>
              <p className="eyebrow">
                {[artist.genre, artist.is_touring ? 'Disponible en tournée' : null].filter(Boolean).join(' · ')}
              </p>
              <h1 className="mt-4 text-5xl md:text-7xl">{artist.name}</h1>
              {artist.short_description && (
                <div className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground prose prose-lg" dangerouslySetInnerHTML={{ __html: sanitizeHtml(artist.short_description) }} />
              )}
            </div>

            <div>
              <div className="border-t border-border pt-6">
                <p className="font-display text-xl">Vous programmez {artist.name} ?</p>
                <p className="mt-1 mb-4 text-sm text-muted-foreground">
                  Indiquez votre date ou votre période, nous revenons vers vous avec nos disponibilités et un devis.
                </p>
                <ShowBookingRequestDialog artistId={artist.id} artistName={artist.name} />
              </div>
              {links.length > 0 && (
                <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
                  {links.map(({ href, label, icon: Icon, external }) => (
                    <li key={label}>
                      <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] hover:text-primary">
                        <Icon className="h-4 w-4" />{label}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {artist.image && (
            <div className="order-first bg-muted lg:order-none">
              <img src={artist.image} alt={artist.name} className="h-full max-h-[80vh] w-full object-cover lg:max-h-none" />
            </div>
          )}
        </header>

        {/* Onglets */}
        <Tabs value={tab} onValueChange={setTab} className="px-4 py-10 md:px-10 md:py-16">
          <TabsList className="mb-10 h-auto w-full justify-start gap-6 overflow-x-auto rounded-none border-b border-border bg-transparent p-0 md:gap-10">
            {TABS.map((x) => (
              <TabsTrigger key={x.value} value={x.value}
                className="rounded-none border-b-2 border-transparent px-0 pb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none">
                {x.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* À propos */}
          <TabsContent value="about">
            <div className="grid gap-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
              <h2 className="text-4xl md:text-5xl">Présentation</h2>
              <div className="prose prose-lg max-w-none" dangerouslySetInnerHTML={{ __html: sanitizeHtml(artist.presentation_text || artist.bio || "Aucune présentation disponible.") }} />
            </div>
          </TabsContent>

          {/* Médias */}
          <TabsContent value="media" className="space-y-14">
            {photos.length > 0 && (
              <section>
                <h3 className={sectionTitle}><ImageIcon className="h-5 w-5" />Photos</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {photos.map((photo, index) => (
                    <button key={index} type="button" onClick={() => setPhoto(photo)} className="group relative aspect-square overflow-hidden bg-muted" aria-label={`Agrandir la photo ${index + 1}`}>
                      <img src={photo} alt={`${artist.name} - Photo ${index + 1}`} loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {artist.video_url && (
              <section>
                <h3 className={sectionTitle}><Video className="h-5 w-5" />Vidéo</h3>
                <div className="aspect-video max-w-5xl overflow-hidden bg-muted">
                  <iframe
                    title={`Vidéo — ${artist.name}`}
                    src={(() => {
                      const url = artist.video_url;
                      if (url.includes('youtube.com') || url.includes('youtu.be')) {
                        const videoId = url.includes('youtu.be') 
                          ? url.split('youtu.be/')[1]?.split('?')[0]
                          : url.split('v=')[1]?.split('&')[0];
                        return `https://www.youtube.com/embed/${videoId}`;
                      }
                      if (url.includes('vimeo.com')) {
                        const videoId = url.split('vimeo.com/')[1]?.split('?')[0];
                        return `https://player.vimeo.com/video/${videoId}`;
                      }
                      if (url.includes('dailymotion.com')) {
                        const videoId = url.split('video/')[1]?.split('?')[0];
                        return `https://www.dailymotion.com/embed/video/${videoId}`;
                      }
                      return url;
                    })()}
                    className="w-full h-full"
                    allowFullScreen
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  />
                </div>
              </section>
            )}

            {artist.audio_files && artist.audio_files.length > 0 && (
              <section>
                <h3 className={sectionTitle}><Music className="h-5 w-5" />Extraits audio</h3>
                <ul className="max-w-3xl border-t border-border">
                  {artist.audio_files.map((audio: any, index: number) => (
                    <li key={index} className="border-b border-border py-4">
                      <p className="font-medium mb-2">{audio.name || `Audio ${index + 1}`}</p>
                      {audio.type === 'link' ? (
                        <a href={audio.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary hover:underline">
                          Écouter sur {audio.name}<ArrowUpRight className="h-4 w-4" />
                        </a>
                      ) : (
                        <audio controls className="w-full">
                          <source src={audio.url} type="audio/mpeg" />
                        </audio>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {photos.length === 0 && !artist.video_url && !(artist.audio_files && artist.audio_files.length > 0) && (
              <p className="text-muted-foreground">Aucun média disponible pour le moment.</p>
            )}
          </TabsContent>

          {/* Documents */}
          <TabsContent value="documents">
            {documents.length > 0 ? (
              <ul className="max-w-3xl border-t border-border">
                {documents.map((doc) => (
                  <li key={doc.label}>
                    <a href={doc.url} target="_blank" rel="noopener noreferrer" className="group flex items-center justify-between gap-4 border-b border-border py-5 hover:text-primary">
                      <span className="flex items-center gap-3 font-display text-xl md:text-2xl"><FileText className="h-5 w-5" />{doc.label}</span>
                      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]"><Download className="h-4 w-4" />Télécharger</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">Aucun document disponible pour le moment.</p>
            )}
          </TabsContent>

          {/* Tournée */}
          <TabsContent value="tour">
            {tourDates.length > 0 ? (
              <ul className="border-t border-border">
                {tourDates.map((event) => {
                  const date = new Date(event.start_date);
                  return (
                    <li key={event.id} className="grid grid-cols-[4.5rem_1fr] items-center gap-x-4 gap-y-1 border-b border-border py-5 md:grid-cols-[9rem_1fr_auto] md:gap-x-8">
                      <time dateTime={event.start_date}>
                        <span className="block font-display text-4xl leading-none md:text-5xl">{date.toLocaleDateString('fr-FR', { day: '2-digit' })}</span>
                        <span className="mt-1 block text-xs uppercase tracking-[0.14em] text-muted-foreground">{date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}</span>
                      </time>
                      <div>
                        <h3 className="text-xl md:text-2xl">{event.title}</h3>
                        <p className="text-sm text-muted-foreground">{[event.venue, event.city].filter(Boolean).filter((v: string, i: number, arr: string[]) => arr.indexOf(v) === i).join(', ')}</p>
                      </div>
                      <span className={`col-start-2 w-fit border px-3 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] md:col-start-auto ${event.status === 'confirmed' ? 'border-foreground' : 'border-primary text-primary'}`}>
                        {event.status === 'confirmed' ? 'Confirmé' : event.status === 'option' ? 'Option' : event.status}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-muted-foreground">Aucune date de tournée programmée pour le moment.</p>
            )}
          </TabsContent>
        </Tabs>
      </article>

      <Dialog open={!!photo} onOpenChange={(o) => !o && setPhoto(null)}>
        <DialogContent className="max-w-5xl border-0 bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">{artist.name}</DialogTitle>
          {photo && <img src={photo} alt={artist.name} className="max-h-[85vh] w-full object-contain" />}
        </DialogContent>
      </Dialog>
    </>
  );
};
