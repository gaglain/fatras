import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface TimedMediaHandle {
  getTime: () => number;
  seek: (seconds: number) => void;
}

export const youtubeId = (url: string): string | null => {
  const m = String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return m ? m[1] : null;
};

export const mediaKindOf = (url: string, kind?: 'audio' | 'video'): 'audio' | 'video' => {
  if (youtubeId(url)) return 'video';
  if (kind) return kind;
  return /\.(mp3|wav|ogg|m4a|flac|aac)(\?|#|$)/i.test(url) ? 'audio' : 'video';
};

let ytApi: Promise<any> | null = null;
const loadYouTube = (): Promise<any> => {
  if (!ytApi) {
    ytApi = new Promise((resolve) => {
      const w = window as any;
      if (w.YT?.Player) return resolve(w.YT);
      const previous = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => { previous?.(); resolve(w.YT); };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(script);
    });
  }
  return ytApi;
};

interface Props { url: string; kind?: 'audio' | 'video' }

export const TimedMediaPlayer = forwardRef<TimedMediaHandle, Props>(({ url, kind }, ref) => {
  const mediaRef = useRef<HTMLMediaElement | null>(null);
  const ytHost = useRef<HTMLDivElement>(null);
  const ytPlayer = useRef<any>(null);
  const yt = youtubeId(url);

  useEffect(() => {
    if (!yt || !ytHost.current) return;
    const host = ytHost.current;
    let cancelled = false;
    loadYouTube().then((YT) => {
      if (cancelled) return;
      const el = document.createElement('div');
      host.appendChild(el);
      ytPlayer.current = new YT.Player(el, { videoId: yt, width: '100%', height: '100%', playerVars: { rel: 0, playsinline: 1 } });
    });
    return () => {
      cancelled = true;
      try { ytPlayer.current?.destroy?.(); } catch { /* already gone */ }
      ytPlayer.current = null;
      host.innerHTML = '';
    };
  }, [yt]);

  useImperativeHandle(ref, () => ({
    getTime: () => {
      if (yt) return Number(ytPlayer.current?.getCurrentTime?.() || 0);
      return mediaRef.current?.currentTime || 0;
    },
    seek: (seconds: number) => {
      if (yt) {
        ytPlayer.current?.seekTo?.(seconds, true);
        ytPlayer.current?.playVideo?.();
        return;
      }
      const el = mediaRef.current;
      if (!el) return;
      el.currentTime = seconds;
      el.play().catch(() => undefined);
    },
  }), [yt]);

  if (!url) {
    return <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">Aucune vidéo ni audio choisi.</div>;
  }
  if (yt) {
    return <div ref={ytHost} className="aspect-video w-full overflow-hidden rounded-md bg-foreground [&>iframe]:h-full [&>iframe]:w-full" />;
  }
  if (mediaKindOf(url, kind) === 'audio') {
    return <audio ref={mediaRef as React.RefObject<HTMLAudioElement>} src={url} controls preload="metadata" className="w-full" />;
  }
  return (
    <video ref={mediaRef as React.RefObject<HTMLVideoElement>} src={url} controls playsInline preload="metadata" className="aspect-video w-full rounded-md bg-foreground" />
  );
});
TimedMediaPlayer.displayName = 'TimedMediaPlayer';
