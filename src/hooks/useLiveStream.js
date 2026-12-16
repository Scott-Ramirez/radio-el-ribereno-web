import { useCallback, useEffect, useRef, useState } from 'react';

export function formatearDuracion(totalSec) {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(
    s
  ).padStart(2, '0')}`;
}

export function useLiveStream(
  streamUrl,
  isLiveOnIcecast,
  onBeforePlay,
  programTitle
) {
  const audioRef = useRef(null);
  const lastVolumeRef = useRef(80);

  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'playing' | 'error'
  const [volumePct, setVolumePct] = useState(80);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  // Cronómetro de tiempo escuchando al aire mientras está reproduciendo
  useEffect(() => {
    if (status !== 'playing') return undefined;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const stopStream = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setStatus('idle');
  }, []);

  const playStream = useCallback(async () => {
    if (!streamUrl) {
      setStatus('error');
      setErrorMsg('URL de streaming no configurada.');
      return;
    }

    const audio = audioRef.current;
    if (!audio) return;

    onBeforePlay?.();
    setErrorMsg('');
    setStatus('loading');

    const separator = streamUrl.includes('?') ? '&' : '?';
    const freshUrl = `${streamUrl}${separator}nocache=${Date.now()}`;

    try {
      audio.src = freshUrl;
      audio.volume = volumePct / 100;
      audio.muted = volumePct === 0;
      await audio.play();
      setStatus('playing');
    } catch {
      setStatus('error');
      setErrorMsg(
        isLiveOnIcecast
          ? 'No se pudo conectar al audio. Intenta de nuevo.'
          : 'Sin transmisión activa desde cabina en este momento.'
      );
    }
  }, [streamUrl, volumePct, isLiveOnIcecast, onBeforePlay]);

  // Integración con Media Session API (pantalla de bloqueo Android / iOS y Bluetooth)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return undefined;
    }

    if (typeof window !== 'undefined' && 'MediaMetadata' in window) {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: programTitle || 'Señal en Vivo',
        artist: 'Radioparlantes el Ribereño',
        album: 'Perifoneo y Radio Comunitaria',
        artwork: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      });
    }

    navigator.mediaSession.playbackState =
      status === 'playing' ? 'playing' : 'paused';

    const acciones = [
      ['play', () => playStream()],
      ['pause', () => stopStream()],
      ['stop', () => stopStream()],
    ];

    for (const [accion, handler] of acciones) {
      try {
        navigator.mediaSession.setActionHandler(accion, handler);
      } catch {
        // Algunos navegadores móviles no soportan la acción 'stop'
      }
    }

    return () => {
      for (const [accion] of acciones) {
        try {
          navigator.mediaSession.setActionHandler(accion, null);
        } catch {
          // Ignorar limpieza de acciones no soportadas
        }
      }
    };
  }, [programTitle, status, playStream, stopStream]);

  const togglePlayback = useCallback(() => {
    if (status === 'playing' || status === 'loading') {
      stopStream();
    } else {
      playStream();
    }
  }, [status, stopStream, playStream]);

  const changeVolumePct = useCallback((nextVal) => {
    const clamped = Math.max(0, Math.min(100, Number(nextVal) || 0));
    if (clamped > 0) {
      lastVolumeRef.current = clamped;
    }
    setVolumePct(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped / 100;
      audioRef.current.muted = clamped === 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (volumePct > 0) {
      lastVolumeRef.current = volumePct;
      changeVolumePct(0);
    } else {
      changeVolumePct(lastVolumeRef.current || 80);
    }
  }, [volumePct, changeVolumePct]);

  const handleAudioPlaying = useCallback(() => {
    setStatus('playing');
    setErrorMsg('');
  }, []);

  const handleAudioPause = useCallback(() => {
    setStatus((prev) => (prev === 'playing' ? 'idle' : prev));
  }, []);

  const handleAudioError = useCallback(() => {
    setStatus((prev) => {
      if (prev === 'idle') return 'idle';
      setErrorMsg(
        isLiveOnIcecast
          ? 'Señal interrumpida. Pulsa Play para reconectar.'
          : 'Cabina fuera del aire en este momento.'
      );
      return 'error';
    });
  }, [isLiveOnIcecast]);

  return {
    audioRef,
    status,
    isPlaying: status === 'playing',
    isLoading: status === 'loading',
    volumePct,
    elapsedSeconds,
    errorMsg,
    togglePlayback,
    stopStream,
    changeVolumePct,
    toggleMute,
    handleAudioPlaying,
    handleAudioPause,
    handleAudioError,
  };
}
