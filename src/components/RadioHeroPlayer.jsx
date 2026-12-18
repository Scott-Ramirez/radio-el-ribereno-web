import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { formatearDuracion } from '../hooks/useLiveStream';

function StationCoverWithVinyl({ isPlaying, compact = false }) {
  const boxSize = compact
    ? 'w-44 h-44 sm:w-52 sm:h-52'
    : 'w-60 h-60 xl:w-64 xl:h-64';
  const vinylSize = compact
    ? 'w-40 h-40 sm:w-48 sm:h-48 -right-11 sm:-right-14'
    : 'w-56 h-56 xl:w-60 xl:h-60 -right-16';

  return (
    <div
      className={`relative select-none shrink-0 ${
        compact ? '-translate-x-5' : 'mr-16'
      }`}
    >
      {/* Disco de vinilo asomándose por la derecha */}
      <div
        aria-hidden="true"
        className={`vinyl-disc ${
          isPlaying ? '' : 'vinyl-paused'
        } ${vinylSize} absolute top-1/2 -translate-y-1/2 rounded-full flex items-center justify-center pointer-events-none`}
      >
        {/* Reflejo sutil del vinilo */}
        <div className="w-full h-full rounded-full bg-[conic-gradient(from_35deg,transparent_0deg,rgba(255,255,255,0.14)_40deg,transparent_85deg,transparent_180deg,rgba(255,255,255,0.12)_220deg,transparent_265deg)]" />
        {/* Centro del disco */}
        <div className="absolute w-4 h-4 rounded-full bg-[#0037B0] ring-2 ring-white/70" />
      </div>

      {/* Portada cuadrada principal de la emisora con logo grande pwa-512x512 */}
      <div
        className={`${boxSize} relative z-10 rounded-2xl bg-white p-3 sm:p-4 shadow-[0_20px_45px_rgba(0,0,0,0.35)] flex items-center justify-center overflow-hidden`}
      >
        <img
          src="/pwa-512x512.png"
          alt="Radioparlantes el Ribereño"
          className="w-full h-full object-contain drop-shadow-sm"
        />
      </div>
    </div>
  );
}

function WaveformBadge({ isPlaying }) {
  return (
    <div
      className={`flex items-center gap-1 h-7 shrink-0 ${
        isPlaying ? '' : 'eq-paused'
      }`}
      aria-hidden="true"
    >
      <span className="eq-bar w-1 h-3.5 rounded-full bg-white" />
      <span className="eq-bar w-1 h-6 rounded-full bg-white" />
      <span className="eq-bar w-1 h-7 rounded-full bg-white" />
      <span className="eq-bar w-1 h-5 rounded-full bg-white" />
      <span className="eq-bar w-1 h-3 rounded-full bg-white" />
    </div>
  );
}

export default function RadioHeroPlayer({
  isPlaying,
  isLoading,
  volumePct,
  elapsedSeconds,
  errorMsg,
  isLiveOnIcecast,
  listenersCount,
  tituloPrograma,
  horarioPrograma,
  locutorPrograma,
  pushSuscrito,
  minimizado,
  onToggleMinimizado,
  onTogglePlay,
  onToggleMute,
  onChangeVolume,
  onActivarAlertas,
  onIrACartelera,
}) {
  const [liked, setLiked] = useState(false);
  const [copiadoMsg, setCopiadoMsg] = useState('');

  const estadoTexto = isLoading
    ? 'CONECTANDO...'
    : isPlaying
      ? 'DIRECTO'
      : isLiveOnIcecast
        ? 'SEÑAL EN VIVO'
        : 'EN PAUSA';

  const volumeIcon =
    volumePct === 0
      ? 'volume_off'
      : volumePct < 40
        ? 'volume_down'
        : 'volume_up';

  const handleCompartir = async () => {
    const shareData = {
      title: 'Radioparlantes el Ribereño',
      text: `Escucha en vivo "${tituloPrograma}" y revisa los anuncios de hoy en Radioparlantes el Ribereño.`,
      url: window.location.origin,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.origin);
        setCopiadoMsg('¡Enlace copiado!');
        window.setTimeout(() => setCopiadoMsg(''), 2500);
      }
    } catch {
      // Usuario canceló menú compartir
    }
  };

  // Vista minimizada cuando el usuario pulsa "Minimizar"
  if (minimizado) {
    return (
      <div className="rounded-xl border border-white/20 bg-light-primary-container/60 px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pausar radio' : 'Reproducir radio'}
            className="shrink-0 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white text-light-primary shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '24px', fontVariationSettings: "'FILL' 1" }}
              >
                {isPlaying ? 'pause' : 'play_arrow'}
              </span>
            )}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-live-signal shrink-0" />
              <span className="font-display text-base font-bold text-white truncate">
                Radioparlantes el Ribereño
              </span>
            </div>
            <p className="font-body text-xs text-light-on-primary-container truncate">
              {tituloPrograma} · {horarioPrograma}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleMinimizado?.(false)}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3.5 py-1.5 font-label text-xs text-white transition-colors cursor-pointer"
        >
          <span
            className="material-symbols-outlined"
            style={{ fontSize: '17px' }}
          >
            open_in_full
          </span>
          <span>Expandir</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full py-2">
      {/* Botón Superior Derecho "Minimizar" (igual a la referencia Web) */}
      <div className="flex justify-end mb-2 lg:mb-0 lg:absolute lg:right-0 lg:top-0 z-20">
        <button
          type="button"
          onClick={() => onToggleMinimizado?.(true)}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm text-white/90 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span
            className="material-symbols-outlined"
            style={{ fontSize: '18px' }}
          >
            close_fullscreen
          </span>
          <span>Minimizar</span>
        </button>
      </div>

      {/* =========================================================
          VISTA MÓVIL / CELULAR (< lg): Vertical centrada con Vinilo
         ========================================================= */}
      <div className="flex flex-col items-center text-center lg:hidden">
        <div className="my-2">
          <StationCoverWithVinyl isPlaying={isPlaying} compact />
        </div>

        {/* Estado DIRECTO | Ubicación */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 font-mono text-[11px] tracking-wide text-white/95 uppercase">
          <span className="inline-flex items-center gap-1.5 font-bold">
            <span
              className={`h-2.5 w-2.5 rounded-full bg-live-signal ring-2 ring-white/30 ${
                isPlaying || isLiveOnIcecast ? 'animate-pulse' : ''
              }`}
            />
            {estadoTexto}
          </span>
          <span className="opacity-50">|</span>
          <span className="text-light-on-primary-container">
            PERIFONEO LOCAL · SEÑAL ONLINE
          </span>
        </div>

        {/* Nombre Principal de la Radio */}
        <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
          El Ribereño
        </h1>
        <p className="mt-0.5 font-body text-sm text-light-on-primary-container">
          Radioparlantes • Música y Avisos
        </p>

        {/* Línea divisoria blanca */}
        <div className="my-4 h-px w-full max-w-xs sm:max-w-sm bg-white/40" />

        {/* Programa / Canción actual con ondas */}
        <div className="flex items-center justify-center gap-3 px-2 max-w-sm">
          <WaveformBadge isPlaying={isPlaying} />
          <div className="text-left min-w-0">
            <h2
              id="hero-show-title"
              className="font-display text-lg font-bold uppercase leading-tight text-white truncate"
            >
              {tituloPrograma}
            </h2>
            <p className="font-body text-xs uppercase tracking-wide text-light-on-primary-container truncate">
              {errorMsg
                ? errorMsg
                : isPlaying
                  ? `${locutorPrograma || 'En cabina'} · ${formatearDuracion(
                      elapsedSeconds
                    )}`
                  : horarioPrograma}
            </p>
          </div>
        </div>

        {/* Barra de Controles Inferior Móvil */}
        <div className="mt-5 flex items-center justify-center gap-4 sm:gap-6 w-full max-w-sm">
          <button
            type="button"
            onClick={() => setLiked((v) => !v)}
            aria-label="Me gusta"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:text-white active:scale-90 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{
                fontSize: '23px',
                fontVariationSettings: liked ? "'FILL' 1" : "'FILL' 0",
                color: liked ? '#FF6B6B' : undefined,
              }}
            >
              favorite
            </span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label="Reconectar señal en vivo"
            title="Reconectar al directo"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:text-white active:scale-90 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '26px', fontVariationSettings: "'FILL' 1" }}
            >
              skip_previous
            </span>
          </button>

          {/* Botón Central Blanco Circular Play / Pause */}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={
              isPlaying ? 'Pausar transmisión' : 'Reproducir transmisión'
            }
            aria-pressed={isPlaying}
            className="inline-flex h-15 w-15 items-center justify-center rounded-full bg-white text-light-primary shadow-[0_10px_25px_rgba(0,0,0,0.3)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            {isLoading ? (
              <Loader2 className="h-7 w-7 animate-spin" />
            ) : (
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '34px', fontVariationSettings: "'FILL' 1" }}
              >
                {isPlaying ? 'pause' : 'play_arrow'}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onIrACartelera}
            aria-label="Ver cartelera de anuncios"
            title="Ver cartelera"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:text-white active:scale-90 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '26px', fontVariationSettings: "'FILL' 1" }}
            >
              skip_next
            </span>
          </button>

          <button
            type="button"
            onClick={handleCompartir}
            aria-label="Compartir radio"
            title="Compartir"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:text-white active:scale-90 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '22px' }}
            >
              share
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label="Silenciar o activar audio"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:text-white active:scale-90 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '23px' }}
            >
              {volumeIcon}
            </span>
          </button>
        </div>

        {copiadoMsg && (
          <span className="mt-2 rounded-full bg-white/20 px-3 py-0.5 font-mono text-xs text-white">
            {copiadoMsg}
          </span>
        )}
      </div>

      {/* =========================================================
          VISTA WEB / ESCRITORIO (>= lg): Horizontal estilo Radio Inca
         ========================================================= */}
      <div className="hidden lg:flex items-center justify-center gap-14 py-6">
        {/* Izquierda: Portada grande + Disco de vinilo */}
        <StationCoverWithVinyl isPlaying={isPlaying} />

        {/* Derecha: Estado, Título Gigante, Divisor, Programa y Controles */}
        <div className="flex-1 min-w-0 max-w-2xl">
          <div className="flex items-center gap-2.5 font-mono text-xs tracking-wider text-white uppercase">
            <span className="inline-flex items-center gap-2 font-bold">
              <span
                className={`h-3 w-3 rounded-full bg-live-signal ring-2 ring-white/30 ${
                  isPlaying || isLiveOnIcecast ? 'animate-pulse' : ''
                }`}
              />
              {estadoTexto}
            </span>
            <span className="opacity-50">|</span>
            <span className="text-light-on-primary-container">
              SEÑAL ONLINE · PERIFONEO LOCAL
              {isLiveOnIcecast && typeof listenersCount === 'number'
                ? ` · ${listenersCount} OYENTES`
                : ''}
            </span>
          </div>

          <h1 className="mt-2 font-display text-5xl font-extrabold tracking-tight text-white">
            Radioparlantes el Ribereño
          </h1>
          <p className="mt-1.5 font-body text-lg text-light-on-primary-container">
            Señal Digital • Variado y Perifoneo Comunitario
          </p>

          {/* Línea divisoria blanca */}
          <div className="my-5 h-px w-full bg-white/45" />

          {/* Programa en línea con ondas */}
          <div className="flex items-center gap-3.5">
            <WaveformBadge isPlaying={isPlaying} />
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                {tituloPrograma}
              </h2>
              <p className="font-body text-sm text-light-on-primary-container truncate">
                {errorMsg
                  ? errorMsg
                  : isPlaying
                    ? `Transmisión en línea · ${formatearDuracion(
                        elapsedSeconds
                      )} al aire`
                    : `Transmisión en línea · ${horarioPrograma}`}
              </p>
            </div>
          </div>

          {/* Controles Multimedia + Slider Blanco de Volumen */}
          <div className="mt-6 flex items-center gap-5">
            <button
              type="button"
              onClick={() => setLiked((v) => !v)}
              aria-label="Me gusta"
              title="Guardar en favoritos"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <span
                className="material-symbols-outlined"
                style={{
                  fontSize: '24px',
                  fontVariationSettings: liked ? "'FILL' 1" : "'FILL' 0",
                  color: liked ? '#FF6B6B' : undefined,
                }}
              >
                favorite
              </span>
            </button>

            <button
              type="button"
              onClick={onTogglePlay}
              aria-label="Reconectar al directo"
              title="Reconectar señal en tiempo real"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '28px', fontVariationSettings: "'FILL' 1" }}
              >
                skip_previous
              </span>
            </button>

            {/* Botón Principal Circular Blanco */}
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={
                isPlaying ? 'Pausar transmisión' : 'Reproducir transmisión'
              }
              aria-pressed={isPlaying}
              className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-white text-light-primary shadow-[0_12px_30px_rgba(0,0,0,0.3)] hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : (
                <span
                  className="material-symbols-outlined"
                  style={{
                    fontSize: '36px',
                    fontVariationSettings: "'FILL' 1",
                  }}
                >
                  {isPlaying ? 'pause' : 'play_arrow'}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onIrACartelera}
              aria-label="Ir a Cartelera"
              title="Explorar anuncios de hoy"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '28px', fontVariationSettings: "'FILL' 1" }}
              >
                skip_next
              </span>
            </button>

            <button
              type="button"
              onClick={onActivarAlertas}
              aria-label="Alertas de perifoneo"
              title={
                pushSuscrito
                  ? 'Alertas Push activas'
                  : 'Activar alertas de perifoneo'
              }
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <span
                className="material-symbols-outlined"
                style={{
                  fontSize: '23px',
                  fontVariationSettings: pushSuscrito ? "'FILL' 1" : "'FILL' 0",
                }}
              >
                tune
              </span>
            </button>

            <button
              type="button"
              onClick={handleCompartir}
              aria-label="Compartir emisora"
              title="Compartir enlace de la radio"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '22px' }}
              >
                share
              </span>
            </button>

            {/* Control de Volumen Blanco integrado */}
            <div className="ml-2 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label="Silenciar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: '23px' }}
                >
                  {volumeIcon}
                </span>
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={volumePct}
                onChange={(e) => onChangeVolume(e.target.value)}
                aria-label="Volumen de la radio"
                className="w-28 accent-white cursor-pointer"
              />
            </div>

            {copiadoMsg && (
              <span className="rounded-full bg-white/20 px-3 py-1 font-mono text-xs text-white">
                {copiadoMsg}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
