import { Loader2 } from 'lucide-react';

export default function LivePlayerBar({
  isPlaying,
  isLoading,
  volumePct,
  errorMsg,
  togglePlayback,
  changeVolumePct,
  toggleMute,
  programTitle,
  isLiveOnIcecast,
  studioCoverUrl,
}) {
  const volumeIcon =
    volumePct === 0
      ? 'volume_off'
      : volumePct < 40
        ? 'volume_down'
        : 'volume_up';

  return (
    <aside
      aria-label="Reproductor persistente"
      className="safe-bottom sticky bottom-0 z-40 w-full bg-light-surface-container-lowest/95 backdrop-blur-md border-t border-light-outline-variant shadow-[0_-4px_20px_rgba(25,28,30,0.08)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-page-margin pt-gutter-sm flex items-center justify-between gap-3 sm:gap-gutter-md">
        <div className="flex items-center gap-3 sm:gap-gutter-md min-w-0 flex-1">
          <button
            type="button"
            onClick={togglePlayback}
            aria-label="Reproducir o pausar transmisión"
            aria-pressed={isPlaying}
            className="shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container active:scale-95 transition-all duration-150 cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <span
                className="material-symbols-outlined"
                style={{
                  fontSize: '22px',
                  fontVariationSettings: "'FILL' 1",
                }}
              >
                {isPlaying ? 'stop' : 'play_arrow'}
              </span>
            )}
          </button>

          <img
            src={studioCoverUrl}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = '/pwa-192x192.png';
            }}
            alt="Logo Radioparlantes el Ribereño"
            className="w-10 h-10 rounded-full object-contain shrink-0 bg-white p-0.5 border border-light-outline-variant"
          />

          <div className="flex flex-col min-w-0 flex-1">
            <div className="flex items-center gap-gutter-xs">
              <span className="font-label text-label-lg text-light-on-surface truncate">
                {programTitle}
              </span>
              {isLiveOnIcecast && (
                <span
                  title="En vivo"
                  className="inline-block w-2 h-2 rounded-full bg-live-signal shrink-0 animate-pulse"
                />
              )}
            </div>
            <span className="font-body text-xs sm:text-body-md text-light-on-surface-variant truncate">
              {errorMsg ||
                (isPlaying
                  ? 'En directo · Audio en tiempo real'
                  : 'Radioparlantes el Ribereño · Toca Play')}
            </span>
          </div>
        </div>

        {/* Control de Volumen (botón táctil en móvil + slider en tablet/escritorio) */}
        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={toggleMute}
            aria-label="Silenciar volumen"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full text-light-on-surface hover:bg-light-surface-container hover:text-light-primary active:scale-95 transition-all duration-150 cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '22px' }}
            >
              {volumeIcon}
            </span>
          </button>
          <label htmlFor="volume-range" className="sr-only">
            Volumen
          </label>
          <input
            id="volume-range"
            type="range"
            min="0"
            max="100"
            value={volumePct}
            onChange={(e) => changeVolumePct(e.target.value)}
            className="hidden sm:inline-block sm:w-28 accent-light-primary cursor-pointer"
          />
          <span className="hidden md:inline font-mono text-mono-sm text-light-on-surface-variant tabular-nums w-9 text-right">
            {volumePct}%
          </span>
        </div>
      </div>
    </aside>
  );
}
