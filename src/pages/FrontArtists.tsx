import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { SEOHead } from '@/components/SEOHead';
import { useFrontShows } from '@/hooks/useFrontCatalog';

const stripHtml = (html?: string | null) => (html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export const FrontArtists: React.FC = () => {
  const { data: shows = [], isLoading } = useFrontShows();

  return (
    <>
      <SEOHead
        title="Spectacles de Rue Musicaux | Concert Théâtre & Théâtre de Rue - Fatras"
        description="Découvrez nos spectacles de rue musicaux : 'À L'Épreuve des Pavés' (concert-théâtre participatif) et 'Live Électrique' (spectacle musical de rue). Spectacles interactifs pour festivals et arts de la rue."
        keywords="spectacle de rue musical, spectacle musical de rue, concert théâtre, théâtre de rue musical, spectacle participatif, spectacle interactif public, spectacle arts de la rue, À L'Épreuve des Pavés, Live Électrique"
        url="https://fatras.net/artistes"
      />
      <div className="py-12 md:py-20">
        <header className="px-4 md:px-10">
          <p className="eyebrow">Spectacles</p>
          <h1 className="mt-4 text-5xl md:text-7xl">Nos spectacles</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Concert-théâtre participatif, spectacle musical de rue interactif : nos créations pour festivals et arts de la rue.
          </p>
        </header>

        {isLoading ? (
          <div className="mt-10 grid grid-cols-1 px-4 md:grid-cols-2 md:px-10 lg:grid-cols-3" aria-busy="true">
            <div className="aspect-[4/5] animate-pulse bg-muted" />
            <div className="aspect-[4/5] animate-pulse bg-secondary" />
          </div>
        ) : shows.length === 0 ? (
          <p className="mt-10 px-4 text-muted-foreground md:px-10">Nos spectacles seront bientôt présentés ici.</p>
        ) : (
          <section className="mt-10 grid grid-cols-1 px-4 md:grid-cols-2 md:px-10 lg:grid-cols-3" aria-label="Liste des spectacles">
            {shows.map((show) => (
              <Link key={show.id} to={`/artistes/${show.slug || show.id}`} aria-label={`Découvrir le spectacle ${show.name}`}
                className="group relative block aspect-[4/5] overflow-hidden bg-muted">
                {show.image && (
                  <img src={show.image} alt={`${show.name} - Spectacle de rue musical`} loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                )}
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-foreground/90 via-foreground/25 to-transparent p-6 text-background md:p-8">
                  <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-background/80">
                    {[show.genre, show.is_touring ? 'En tournée' : null].filter(Boolean).join(' · ')}
                  </span>
                  <h2 className="mt-2 text-3xl leading-tight md:text-4xl">{show.name}</h2>
                  {stripHtml(show.short_description) && (
                    <p className="mt-3 line-clamp-3 text-sm text-background/85">{stripHtml(show.short_description)}</p>
                  )}
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em]">
                    Découvrir le spectacle<ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </section>
        )}
      </div>
    </>
  );
};
