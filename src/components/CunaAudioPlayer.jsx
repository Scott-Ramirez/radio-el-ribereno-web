import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

function formatearSegundos(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/**
 * Reproductor personalizado de cuñas radiales:
 * - Oculta el elemento <audio> nativo, eliminando por completo el menú "⋮ -> Descargar"
 * - Soporta barra de progreso interactiva y coordinación con el stream en vivo
 */
export default function CunaAudioPlayer({
  anuncioId,
  audioUrl,
  activeAudioId,
  onPlayCuna,
  variant = 'card', // 'card' | 'featured'
}) {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Si otro audio o la radio en vivo comienzan a sonar, pausamos esta cuña
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (activeAudioId !== anuncioId && !audio.paused) {
      audio.pause();
    }
  }, [activeAudioId, anuncioId]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    onPlayCuna?.(anuncioId);
    setIsLoading(true);
    try {
      await audio.play();
    } catch {
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const nextTime = Number(e.target.value);
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const pct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const isFeatured = variant === 'featured';

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={`select-none rounded-sm border transition-colors ${
        isFeatured
          ? 'bg-light-primary/5 border-light-primary/25 p-3'
          : 'bg-light-surface border-light-outline-variant p-2.5'
      }`}
    >
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        controlsList="nodownload noplaybackrate"
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime || 0);
        }}
        onPlay={() => {
          setIsPlaying(true);
          setIsLoading(false);
        }}
        onPause={() => {
          setIsPlaying(false);
        }}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
      />

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={
            isPlaying ? 'Pausar cuña grabada' : 'Escuchar cuña grabada'
          }
          className={`shrink-0 inline-flex items-center justify-center rounded-full transition-all active:scale-95 cursor-pointer ${
            isPlaying
              ? 'bg-live-signal text-on-live-signal'
              : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
          } ${isFeatured ? 'w-10 h-10' : 'w-9 h-9'}`}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <span
              className="material-symbols-outlined"
              style={{
                fontSize: isFeatured ? '22px' : '20px',
                fontVariationSettings: "'FILL' 1",
              }}
            >
              {isPlaying ? 'pause' : 'play_arrow'}
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary truncate">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '15px' }}
                aria-hidden="true"
              >
                graphic_eq
              </span>
              <span>{isPlaying ? 'Reproduciendo cuña' : 'Escuchar cuña radial'}</span>
            </span>

            <span className="shrink-0 font-mono text-[11px] text-light-on-surface-variant tabular-nums">
              {formatearSegundos(currentTime)}
              {duration > 0 ? ` / ${formatearSegundos(duration)}` : ''}
            </span>
          </div>

          {/* Barra de progreso personalizada sin menú de descarga */}
          <div className="relative flex items-center h-3">
            <div className="w-full h-1.5 rounded-full bg-light-outline-variant/60 overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-100 ${
                  isPlaying ? 'bg-live-signal' : 'bg-light-primary'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <input
              type="range"
              min="0"
              max={duration || 100}
              step="0.1"
              value={currentTime}
              onChange={handleSeek}
              disabled={!duration}
              aria-label="Posición del audio de la cuña"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
