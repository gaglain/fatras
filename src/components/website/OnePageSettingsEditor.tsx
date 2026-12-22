import React, { useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useOnePageSettings, useSaveOnePageSettings } from '@/hooks/useOnePageSettings';
import { OnePageSettings, PlayerChoice, defaultOnePageSettings, safeExternalUrl } from '@/lib/onePageSettings';

const STREAMING_FIELDS: { key: keyof OnePageSettings['streaming']; label: string; placeholder: string }[] = [
  { key: 'spotify', label: 'Spotify', placeholder: 'https://open.spotify.com/artist/…' },
  { key: 'deezer', label: 'Deezer', placeholder: 'https://www.deezer.com/fr/artist/…' },
  { key: 'appleMusic', label: 'Apple Music', placeholder: 'https://music.apple.com/fr/artist/…' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://www.youtube.com/@…' },
];

const SOCIAL_FIELDS: { key: keyof OnePageSettings['social']; label: string; placeholder: string }[] = [
  { key: 'facebook', label: 'Facebook', placeholder: 'https://www.facebook.com/…' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://www.instagram.com/…' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://www.youtube.com/@…' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/company/…' },
  { key: 'bandcamp', label: 'Bandcamp', placeholder: 'https://….bandcamp.com/' },
  { key: 'bandsintown', label: 'Bandsintown', placeholder: 'https://www.bandsintown.com/a/…' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://www.tiktok.com/@…' },
];

/** Back-office : textes et liens de streaming de la page d'accueil publique. */
export const OnePageSettingsEditor: React.FC = () => {
  const { data, isLoading, isError } = useOnePageSettings();
  const save = useSaveOnePageSettings();
  const [form, setForm] = useState<OnePageSettings>(defaultOnePageSettings);

  useEffect(() => {
    if (data?.settings) setForm(data.settings);
  }, [data]);

  const set = <K extends keyof OnePageSettings>(key: K, value: OnePageSettings[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));
  const setStreaming = (key: keyof OnePageSettings['streaming'], value: string) =>
    setForm((prev) => ({ ...prev, streaming: { ...prev.streaming, [key]: value } }));

  const setSocial = (key: keyof OnePageSettings['social'], value: string) =>
    setForm((prev) => ({ ...prev, social: { ...prev.social, [key]: value } }));

  const invalidSocial = SOCIAL_FIELDS.filter((f) => form.social[f.key].trim() && !safeExternalUrl(form.social[f.key]));
  const invalid = [
    ...STREAMING_FIELDS.filter((f) => form.streaming[f.key].trim() && !safeExternalUrl(form.streaming[f.key])),
    ...invalidSocial,
  ];

  const handleSave = () => {
    if (invalid.length) {
      toast.error(`Lien invalide : ${invalid.map((f) => f.label).join(', ')}. Collez l'adresse complète, avec https://`);
      return;
    }
    save.mutate(form, {
      onSuccess: () => toast.success('Page d\'accueil mise à jour'),
      onError: (e: any) => toast.error(e?.message || 'Enregistrement impossible'),
    });
  };

  if (isLoading) {
    return <div className="flex items-center justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      {isError && <p className="text-sm text-destructive">Les réglages enregistrés n'ont pas pu être chargés ; les valeurs par défaut sont affichées.</p>}

      <Card>
        <CardHeader>
          <CardTitle>Musique en ligne</CardTitle>
          <CardDescription>Collez l'adresse de la page Fatras sur chaque plateforme. Un champ vide masque la plateforme sur le site.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {STREAMING_FIELDS.map((f) => (
              <div key={f.key}>
                <Label htmlFor={`streaming-${f.key}`}>{f.label}</Label>
                <Input
                  id={`streaming-${f.key}`}
                  type="url"
                  inputMode="url"
                  placeholder={f.placeholder}
                  value={form.streaming[f.key]}
                  onChange={(e) => setStreaming(f.key, e.target.value)}
                  className={invalid.some((i) => i === f) ? 'border-destructive' : ''}
                />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="onepage-player">Lecteur affiché sur le site</Label>
              <Select value={form.player} onValueChange={(v) => set('player', v as PlayerChoice)}>
                <SelectTrigger id="onepage-player"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="spotify">Lecteur Spotify</SelectItem>
                  <SelectItem value="deezer">Lecteur Deezer</SelectItem>
                  <SelectItem value="none">Aucun lecteur, seulement les liens</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="onepage-music-title">Titre de la section</Label>
              <Input id="onepage-music-title" value={form.musicTitle} onChange={(e) => set('musicTitle', e.target.value)} />
            </div>
          </div>
          <div>
            <Label htmlFor="onepage-music-text">Texte de la section (facultatif)</Label>
            <Textarea id="onepage-music-text" rows={2} value={form.musicText} onChange={(e) => set('musicText', e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Réseaux sociaux</CardTitle>
          <CardDescription>Ces liens s'affichent en bas de toutes les pages du site. Un champ vide masque le réseau.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {SOCIAL_FIELDS.map((f) => (
              <div key={f.key}>
                <Label htmlFor={`social-${f.key}`}>{f.label}</Label>
                <Input
                  id={`social-${f.key}`}
                  type="url"
                  inputMode="url"
                  placeholder={f.placeholder}
                  value={form.social[f.key]}
                  onChange={(e) => setSocial(f.key, e.target.value)}
                  className={invalidSocial.includes(f) ? 'border-destructive' : ''}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Haut de page</CardTitle>
          <CardDescription>Le grand titre et la phrase d'accroche affichés au-dessus de la mosaïque.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="onepage-hero-title">Grand titre</Label>
              <Input id="onepage-hero-title" value={form.heroTitle} onChange={(e) => set('heroTitle', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="onepage-hero-eyebrow">Petite ligne au-dessus du titre</Label>
              <Input id="onepage-hero-eyebrow" value={form.heroEyebrow} onChange={(e) => set('heroEyebrow', e.target.value)} />
            </div>
          </div>
          <div>
            <Label htmlFor="onepage-hero-text">Phrase d'accroche</Label>
            <Textarea id="onepage-hero-text" rows={2} value={form.heroText} onChange={(e) => set('heroText', e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>La compagnie</CardTitle>
          <CardDescription>Texte de présentation, suivi d'un lien vers une page du site (par exemple la biographie).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="onepage-about-title">Titre</Label>
            <Input id="onepage-about-title" value={form.aboutTitle} onChange={(e) => set('aboutTitle', e.target.value)} />
          </div>
          <div>
            <Label htmlFor="onepage-about-text">Texte de présentation</Label>
            <Textarea id="onepage-about-text" rows={6} value={form.aboutText} onChange={(e) => set('aboutText', e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="onepage-about-link-label">Texte du lien</Label>
              <Input id="onepage-about-link-label" value={form.aboutLinkLabel} onChange={(e) => set('aboutLinkLabel', e.target.value)} />
            </div>
            <div>
              <Label htmlFor="onepage-about-link-url">Page du site</Label>
              <Input id="onepage-about-link-url" placeholder="/biographie" value={form.aboutLinkUrl} onChange={(e) => set('aboutLinkUrl', e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        La mosaïque se remplit toute seule avec vos spectacles actifs, leurs photos officielles et les prochaines dates confirmées.
      </p>

      <Button onClick={handleSave} disabled={save.isPending} className="w-full sm:w-auto">
        {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
        Enregistrer la page d'accueil
      </Button>
    </div>
  );
};
