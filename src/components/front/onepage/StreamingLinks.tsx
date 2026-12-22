import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { OnePageSettings, safeExternalUrl } from '@/lib/onePageSettings';

const PLATFORMS: { key: keyof OnePageSettings['streaming']; label: string }[] = [
  { key: 'spotify', label: 'Spotify' },
  { key: 'deezer', label: 'Deezer' },
  { key: 'appleMusic', label: 'Apple Music' },
  { key: 'youtube', label: 'YouTube' },
];

export function streamingPlatforms(streaming: OnePageSettings['streaming']) {
  return PLATFORMS
    .map((p) => ({ ...p, url: safeExternalUrl(streaming[p.key]) }))
    .filter((p): p is { key: keyof OnePageSettings['streaming']; label: string; url: string } => !!p.url);
}

export const StreamingLinks: React.FC<{ streaming: OnePageSettings['streaming']; className?: string; linkClassName?: string }> = ({
  streaming,
  className = '',
  linkClassName = 'border border-border px-5 py-3 hover:bg-foreground hover:text-background',
}) => (
  <ul className={`flex flex-wrap gap-3 ${className}`}>
    {streamingPlatforms(streaming).map((p) => (
      <li key={p.key}>
        <a
          href={p.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Écouter sur ${p.label}`}
          className={`inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] transition-colors ${linkClassName}`}
        >
          {p.label}<ArrowUpRight className="h-4 w-4" />
        </a>
      </li>
    ))}
  </ul>
);
