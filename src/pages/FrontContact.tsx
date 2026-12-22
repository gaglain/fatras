import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Send, Loader2 } from 'lucide-react';
import { useFrontShows } from '@/hooks/useFrontCatalog';
import { withShow } from '@/lib/contactShow';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { z } from 'zod';

const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Le nom doit contenir au moins 2 caractères').max(100, 'Le nom est trop long'),
  email: z.string().trim().email('Adresse email invalide').max(255, 'Email trop long'),
  phone: z.string().trim().max(20, 'Numéro trop long').optional(),
  subject: z.string().trim().min(2, 'Le sujet doit contenir au moins 2 caractères').max(200, 'Sujet trop long'),
  message: z.string().trim().min(10, 'Le message doit contenir au moins 10 caractères').max(5000, 'Message trop long')
});

const NO_SHOW = 'none';

interface ContactInfo {
  email: string;
  phone: string;
  address: string;
  city: string;
}

export const FrontContact: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showId, setShowId] = useState(NO_SHOW);
  const { data: shows = [] } = useFrontShows();
  const [startedAt] = useState(() => Date.now());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [contactInfo, setContactInfo] = useState<ContactInfo>({
    email: 'Booking@fatras.net',
    phone: '',
    address: '',
    city: ''
  });

  useEffect(() => {
    loadContactInfo();
  }, []);

  const loadContactInfo = async () => {
    try {
      const { data: settings, error } = await supabase
        .from('app_settings')
        .select('setting_key, setting_value')
        .in('setting_key', [
          'contact_email',
          'contact_phone', 
          'contact_address',
          'contact_city'
        ]);

      if (error) return;

      if (settings && settings.length > 0) {
        const configMap = settings.reduce((acc: Record<string, string>, s) => {
          acc[s.setting_key] = s.setting_value;
          return acc;
        }, {});

        setContactInfo({
          email: configMap.contact_email || 'Booking@fatras.net',
          phone: configMap.contact_phone || '',
          address: configMap.contact_address || '',
          city: configMap.contact_city || ''
        });
      }
    } catch {
      // silently fail
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    
    const result = contactFormSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach(err => {
        if (err.path[0]) {
          fieldErrors[err.path[0] as string] = err.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke('send-contact-form', {
        body: {
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone?.trim() || undefined,
          ...withShow(shows.find((s) => s.id === showId)?.name, formData.subject.trim(), formData.message.trim()),
          elapsedMs: Date.now() - startedAt,
        }
      });

      if (error) throw error;

      if (data?.success) {
        toast.success('Message envoyé avec succès ! Nous vous répondrons rapidement.');
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
        setShowId(NO_SHOW);
      } else {
        throw new Error(data?.error || 'Erreur lors de l\'envoi');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de l\'envoi du message. Veuillez réessayer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const field = 'rounded-none border-0 border-b border-border bg-transparent px-0 shadow-none focus-visible:ring-0 focus-visible:border-primary';
  const Heading = embedded ? 'h2' : 'h1';

  return (
    <div className="px-4 py-16 md:px-10 md:py-24">
      <div className="mb-10">
        <p className="eyebrow">Contact & programmation</p>
        <Heading className="mt-4 text-4xl md:text-6xl text-foreground">Programmer un spectacle</Heading>
        <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
          Une date, une question, une demande de devis ? Choisissez le spectacle et écrivez-nous, nous vous répondrons rapidement.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[2fr_1fr] lg:gap-20">
        <form onSubmit={handleSubmit} className="space-y-7">
          <div>
            <Label htmlFor="contact-show" className="eyebrow">Spectacle souhaité</Label>
            <Select value={showId} onValueChange={setShowId}>
              <SelectTrigger id="contact-show" className={`${field} mt-1 h-12 text-lg`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_SHOW}>Pas de spectacle précis</SelectItem>
                {shows.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
            <div>
              <Label htmlFor="name" className="eyebrow">Nom complet *</Label>
              <Input id="name" name="name" placeholder="Votre nom" value={formData.name} onChange={handleChange} required
                className={`${field} ${errors.name ? 'border-destructive' : ''}`} />
              {errors.name && <p className="text-destructive text-sm mt-1">{errors.name}</p>}
            </div>
            <div>
              <Label htmlFor="email" className="eyebrow">Email *</Label>
              <Input id="email" name="email" type="email" placeholder="Votre email" value={formData.email} onChange={handleChange} required
                className={`${field} ${errors.email ? 'border-destructive' : ''}`} />
              {errors.email && <p className="text-destructive text-sm mt-1">{errors.email}</p>}
            </div>
            <div>
              <Label htmlFor="phone" className="eyebrow">Téléphone</Label>
              <Input id="phone" name="phone" type="tel" placeholder="06 12 34 56 78" value={formData.phone} onChange={handleChange}
                className={`${field} ${errors.phone ? 'border-destructive' : ''}`} />
              {errors.phone && <p className="text-destructive text-sm mt-1">{errors.phone}</p>}
            </div>
            <div>
              <Label htmlFor="subject" className="eyebrow">Sujet *</Label>
              <Input id="subject" name="subject" placeholder="Demande de date, devis, presse…" value={formData.subject} onChange={handleChange} required
                className={`${field} ${errors.subject ? 'border-destructive' : ''}`} />
              {errors.subject && <p className="text-destructive text-sm mt-1">{errors.subject}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="message" className="eyebrow">Message *</Label>
            <Textarea id="message" name="message" placeholder="Date ou période souhaitée, lieu, jauge…" rows={5} value={formData.message} onChange={handleChange} required
              className={`${field} resize-y ${errors.message ? 'border-destructive' : ''}`} />
            {errors.message && <p className="text-destructive text-sm mt-1">{errors.message}</p>}
          </div>

          <Button type="submit" disabled={isSubmitting} className="h-12 rounded-none px-8 text-xs font-semibold uppercase tracking-[0.14em]">
            {isSubmitting ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Envoi en cours...</>
            ) : (
              <><Send className="h-4 w-4 mr-2" />Envoyer le message</>
            )}
          </Button>
        </form>

        <dl className="space-y-8 border-t border-border pt-8 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
          {contactInfo.email && (
            <div>
              <dt className="eyebrow">Email</dt>
              <dd className="mt-2 text-xl">
                <a href={`mailto:${contactInfo.email}`} className="hover:text-primary break-all">{contactInfo.email}</a>
              </dd>
            </div>
          )}
          {contactInfo.phone && (
            <div>
              <dt className="eyebrow">Téléphone</dt>
              <dd className="mt-2 text-xl">
                <a href={`tel:${contactInfo.phone}`} className="hover:text-primary">{contactInfo.phone}</a>
              </dd>
            </div>
          )}
          {(contactInfo.address || contactInfo.city) && (
            <div>
              <dt className="eyebrow">Adresse</dt>
              <dd className="mt-2 text-xl">
                {contactInfo.address && <>{contactInfo.address}<br /></>}
                {contactInfo.city}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
};
