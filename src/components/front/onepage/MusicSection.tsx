import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { OnePageSettings, deezerEmbedUrl, spotifyEmbedUrl } from '@/lib/onePageSettings';
import { StreamingLinks } from './StreamingLinks';

/** Section Musique : liens vers les plateformes et lecteur chargé seulement à la demande du visiteur. */
export const MusicSection: React.FC<{ settings: OnePageSettings }> = ({ settings }) => {
  const [playerOpen, setPlayerOpen] = useState(false);
  const { streaming, player } = settings;

  const embed =
    player === 'spotify' ? spotifyEmbedUrl(streaming.spotify)
    : player === 'deezer' ? deezerEmbedUrl(streaming.deezer)
    : null;
  const playerName = player === 'deezer' ? 'Deezer' : 'Spotify';

  return (
    <section id="musique" className="scroll-mt-16 bg-foreground text-background">
      <div className="grid gap-10 px-4 py-16 md:px-10 md:py-24 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-background/60">Musique</p>
          <h2 className="mt-4 text-4xl md:text-6xl">{settings.musicTitle}</h2>
          {settings.musicText && (
            <p className="mt-6 max-w-xl whitespace-pre-line text-lg text-background/80">{settings.musicText}</p>
          )}
          <StreamingLinks
            streaming={streaming}
            className="mt-8"
            linkClassName="border border-background/40 px-5 py-3 hover:bg-primary hover:border-primary hover:text-primary-foreground"
          />
        </div>

        {embed && (
          <div className="min-h-[352px]">
            {playerOpen ? (
              <iframe
                title={`Lecteur ${playerName} — Fatras`}
                src={embed}
                width="100%"
                height="352"
                loading="lazy"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                className="block border-0"
              />
            ) : (
              <button
                type="button"
                onClick={() => setPlayerOpen(true)}
                className="group flex h-full min-h-[352px] w-full flex-col items-center justify-center gap-5 border border-background/30 hover:border-primary transition-colors"
              >
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-110">
                  <Play className="h-8 w-8 translate-x-0.5" />
                </span>
                <span className="text-sm font-semibold uppercase tracking-[0.14em]">Ouvrir le lecteur {playerName}</span>
                <span className="max-w-xs text-center text-xs text-background/60">
                  Le lecteur est fourni par {playerName}, qui peut déposer ses propres cookies.
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
