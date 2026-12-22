import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { OnePageHeader } from './front/onepage/OnePageHeader';
import { OnePageFooter } from './front/onepage/OnePageFooter';
import { PublicChatWidget } from './PublicChatWidget';
import { RGPDModule } from './RGPDModule';
import { DeferredAnalytics } from './DeferredAnalytics';
import { supabase } from '@/integrations/supabase/client';

interface FrontLayoutProps {
  children?: React.ReactNode;
}

interface WebsiteSettings {
  siteName: string;
  siteDescription: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  socialLinks: {
    facebook: string;
    instagram: string;
    twitter: string;
    youtube: string;
    linkedin: string;
  };
  googleAnalyticsId?: string;
  facebookPixelId?: string;
}

export const FrontLayout: React.FC<FrontLayoutProps> = ({ children }) => {
  const [settings, setSettings] = useState<WebsiteSettings>({
    siteName: 'Fatras',
    siteDescription: 'Chansons de rue et de Scène',
    contactEmail: 'contact@fatras.net',
    contactPhone: '',
    address: '',
    socialLinks: {
      facebook: '',
      instagram: '',
      twitter: '',
      youtube: '',
      linkedin: ''
    }
  });

  useEffect(() => {
    
    const applyMetaDescription = (description: string) => {
      let metaDescription = document.querySelector('meta[name="description"]');
      if (!metaDescription) {
        metaDescription = document.createElement('meta');
        metaDescription.setAttribute('name', 'description');
        document.head.appendChild(metaDescription);
      }
      metaDescription.setAttribute('content', description);
      
      // Also update OG description
      let ogDescription = document.querySelector('meta[property="og:description"]');
      if (!ogDescription) {
        ogDescription = document.createElement('meta');
        ogDescription.setAttribute('property', 'og:description');
        document.head.appendChild(ogDescription);
      }
      ogDescription.setAttribute('content', description);
    };
    
    const loadSettings = async () => {
      try {
        // Identifier l'utilisateur courant (si connecté) afin de charger LES bons paramètres
        const { data: authData } = await supabase.auth.getUser();
        const userId = authData?.user?.id;

        // Charger depuis Supabase en priorité
        const designQuery = supabase.from('website_designs').select('*').limit(1);
        const { data: designData } = userId
          ? await designQuery.eq('user_id', userId).maybeSingle()
          : await designQuery.maybeSingle();
        
        // Charger les paramètres SEO
        const { data: seoData } = await supabase
          .from('website_seo')
          .select('site_description')
          .maybeSingle();
        
        // Charger websiteConfig qui contient toutes les infos y compris socialLinks
        const settingsQuery = supabase
          .from('app_settings')
          .select('setting_key, setting_value')
          .in('setting_key', [
            'websiteConfig',
            'contact_email',
            'contact_phone',
            'address',
            'google_analytics_id',
            'facebook_pixel_id'
          ]);
        const { data: appSettings } = userId
          ? await settingsQuery.eq('user_id', userId)
          : await settingsQuery;

        let merged: WebsiteSettings = { ...settings };
        
        if (designData) {
          merged.siteName = designData.site_name || merged.siteName;
        }
        
        // Appliquer la meta description depuis SEO ou websiteConfig
        if (seoData?.site_description) {
          merged.siteDescription = seoData.site_description;
        }
        
        if (appSettings) {
          const settingsMap = Object.fromEntries(
            appSettings.map(s => [s.setting_key, s.setting_value])
          );
          
          // Priorité au websiteConfig qui contient tout
          if (settingsMap['websiteConfig']) {
            try {
              const config = JSON.parse(settingsMap['websiteConfig']);
              merged.contactEmail = config.contactEmail || merged.contactEmail;
              merged.contactPhone = config.contactPhone || merged.contactPhone;
              merged.address = config.address || merged.address;
              merged.googleAnalyticsId = config.googleAnalyticsId || merged.googleAnalyticsId;
              merged.facebookPixelId = config.facebookPixelId || merged.facebookPixelId;
              merged.socialLinks = config.socialLinks || merged.socialLinks;
              // Fallback description from config if not in SEO
              if (!merged.siteDescription && config.siteDescription) {
                merged.siteDescription = config.siteDescription;
              }
            } catch {
              // Error parsing websiteConfig
            }
          } else {
            // Fallback sur les clés individuelles
            merged.contactEmail = settingsMap['contact_email'] || merged.contactEmail;
            merged.contactPhone = settingsMap['contact_phone'] || merged.contactPhone;
            merged.address = settingsMap['address'] || merged.address;
            merged.googleAnalyticsId = settingsMap['google_analytics_id'];
            merged.facebookPixelId = settingsMap['facebook_pixel_id'];
          }
        }

        // Fallback sur localStorage si rien en base
        if (!designData) {
          const savedWebsiteSettings = localStorage.getItem('websiteSettings');
          if (savedWebsiteSettings) {
            const parsed = JSON.parse(savedWebsiteSettings);
            merged = { ...merged, ...parsed };
          }
        }

        setSettings(merged);
        if (merged.siteName) document.title = merged.siteName;
        if (merged.siteDescription) applyMetaDescription(merged.siteDescription);
      } catch {
        // Error loading settings
      }
    };

    // Chargement initial unique
    loadSettings();

    const handleSettingsUpdate = () => {
      loadSettings();
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'websiteSettings' || event.key === 'websiteDesign' || event.key === 'site_settings' || event.key === 'websiteConfig') {
        loadSettings();
      }
    };

    // Écouter les événements de mise à jour (sans polling)
    window.addEventListener('websiteSettingsUpdated', handleSettingsUpdate);
    window.addEventListener('siteSettingsUpdated', handleSettingsUpdate);
    window.addEventListener('websiteDesignUpdated', handleSettingsUpdate);
    window.addEventListener('websiteSettingsSaved', handleSettingsUpdate);
    window.addEventListener('websiteConfigChanged', handleSettingsUpdate);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('websiteSettingsUpdated', handleSettingsUpdate);
      window.removeEventListener('siteSettingsUpdated', handleSettingsUpdate);
      window.removeEventListener('websiteDesignUpdated', handleSettingsUpdate);
      window.removeEventListener('websiteSettingsSaved', handleSettingsUpdate);
      window.removeEventListener('websiteConfigChanged', handleSettingsUpdate);
      window.removeEventListener('storage', handleStorageChange);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen flex flex-col" data-theme-element="page">
      {/* Analytics différés pour améliorer le FCP/LCP */}
      <DeferredAnalytics 
        googleAnalyticsId={settings.googleAnalyticsId}
        facebookPixelId={settings.facebookPixelId}
      />
      
      {/* Navigation dynamique synchronisée */}
      <OnePageHeader />
      
      {/* Main Content */}
      <main className="flex-1" data-theme-element="main">
        {children || <Outlet />}
      </main>
      
      <OnePageFooter />

      {/* Chat Widget */}
      <PublicChatWidget />
      
      {/* RGPD Module */}
      <RGPDModule />
    </div>
  );
};
