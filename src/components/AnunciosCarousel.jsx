import { useCallback, useEffect, useRef, useState } from 'react';
import { ESTILOS_CATEGORIA, ICONO_CATEGORIA } from '../constants/categorias';
import {
  construirEnlaceWhatsApp,
  formatearEstadoVigencia,
  formatearHoraPublicacion,
} from '../utils/tiempoVigencia';
import TextoEstilizado from '../utils/textoEstilizado';
import CunaAudioPlayer from './CunaAudioPlayer';

const INTERVALO_MS = 20000;

export default function AnunciosCarousel({
  anuncios,
  ahoraMs,
  activeAudioId,
  onPlayCuna,
  onOpenImage,
  onSolicitarEspacio,
  onVerCartelera,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [progresoPct, setProgresoPct] = useState(0);
  const touchStartXRef = useRef(null);

  const total = anuncios.length;
  const safeIndex = total > 0 ? currentIndex % total : 0;
  const actual = total > 0 ? anuncios[safeIndex] : null;

  const irSiguiente = useCallback(() => {
    setProgresoPct(0);
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % total);
  }, [total]);

  const irAnterior = useCallback(() => {
    setProgresoPct(0);
    if (total <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const seleccionarSlide = (idx) => {
    setProgresoPct(0);
    setCurrentIndex(idx);
  };

  // Solo pausamos automáticamente si el usuario está escuchando la cuña del anuncio
  const reproduciendoEnCarrusel =
    Boolean(activeAudioId) && anuncios.some((item) => item.id === activeAudioId);

  const giroActivo = total > 1 && autoPlay && !reproduciendoEnCarrusel;

  useEffect(() => {
    if (!giroActivo) return undefined;

    const pasoMs = 200;
    const incremento = (pasoMs / INTERVALO_MS) * 100;

    const timer = window.setInterval(() => {
      setProgresoPct((prev) => {
        if (prev + incremento >= 100) {
          setCurrentIndex((idx) => (idx + 1) % total);
          return 0;
        }
        return prev + incremento;
      });
    }, pasoMs);

    return () => window.clearInterval(timer);
  }, [giroActivo, total]);

  if (!actual) return null;

  const cat = actual.categoria || 'General';
  const estiloCat = ESTILOS_CATEGORIA[cat] || ESTILOS_CATEGORIA.General;
  const iconoCat = ICONO_CATEGORIA[cat] || 'campaign';
  const vigencia = formatearEstadoVigencia(actual.fecha_fin, ahoraMs);
  const publicado = formatearHoraPublicacion(
    actual.fecha_inicio || actual.created_at
  );
  const waUrl = construirEnlaceWhatsApp(actual.whatsapp_contacto, actual);

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    if (Math.abs(deltaX) > 45) {
      if (deltaX < 0) irSiguiente();
      else irAnterior();
    }
    touchStartXRef.current = null;
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden rounded-2xl border border-light-primary/20 bg-light-surface-container-lowest shadow-[0_20px_50px_-16px_rgba(0,55,176,0.22)]"
    >
      {/* Cabecera degradada azul real con controles limpios */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-gradient-to-r from-[#00247A] via-light-primary to-light-primary-container px-4 sm:px-6 py-3 text-light-on-primary">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-live-signal px-3 py-1 font-label text-[11px] uppercase tracking-wider text-on-live-signal shadow-xs">
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '14px', fontVariationSettings: "'FILL' 1" }}
            >
              auto_awesome
            </span>
            Vitrina Destacada
          </span>
          <span className="font-mono text-mono-sm text-light-on-primary-container tabular-nums">
            {safeIndex + 1} de {total}
          </span>
        </div>

        {/* Controles superiores */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={irAnterior}
            disabled={total <= 1}
            aria-label="Anuncio anterior"
            title="Anterior"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 disabled:opacity-35 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '19px' }}
            >
              chevron_left
            </span>
          </button>

          {total > 1 && (
            <button
              type="button"
              onClick={() => setAutoPlay((v) => !v)}
              aria-label={
                autoPlay
                  ? 'Pausar cambio automático'
                  : 'Activar cambio automático'
              }
              title={
                autoPlay
                  ? 'Pausar rotación automática (20s)'
                  : 'Reanudar rotación automática (20s)'
              }
              className="inline-flex h-8 items-center gap-1 rounded-full bg-white/15 px-2.5 font-mono text-[11px] text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '15px', fontVariationSettings: "'FILL' 1" }}
              >
                {giroActivo ? 'pause' : 'play_arrow'}
              </span>
              <span className="hidden sm:inline">
                {giroActivo ? 'Auto 20s' : 'Pausado'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={irSiguiente}
            disabled={total <= 1}
            aria-label="Siguiente anuncio"
            title="Siguiente"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 disabled:opacity-35 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '19px' }}
            >
              chevron_right
            </span>
          </button>

          {onVerCartelera && (
            <button
              type="button"
              onClick={onVerCartelera}
              className="ml-1 inline-flex items-center gap-1 rounded-full bg-white text-light-primary hover:bg-light-on-primary-container px-3.5 py-1.5 font-label text-xs shadow-2xs transition-colors cursor-pointer"
            >
              <span>Ver todos ({total})</span>
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '15px' }}
              >
                arrow_forward
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Barra visual de progreso (20 segundos por anuncio) */}
      {total > 1 && (
        <div className="h-1 w-full bg-light-primary/15 overflow-hidden">
          <div
            className="h-full bg-live-signal transition-[width] duration-200 ease-linear"
            style={{ width: `${giroActivo ? progresoPct : 0}%` }}
          />
        </div>
      )}

      {/* Cuerpo dividido: Afiche Protagonista Grande (Izq) + Detalle Estilizado (Der) */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12">
        {/* Flechas flotantes laterales */}
        {total > 1 && (
          <button
            type="button"
            onClick={irAnterior}
            aria-label="Anterior"
            className="absolute left-3 top-48 lg:top-1/2 lg:-translate-y-1/2 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-inverse-surface/80 text-white backdrop-blur-xs shadow-lg hover:bg-light-inverse-surface active:scale-95 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '24px' }}
            >
              chevron_left
            </span>
          </button>
        )}

        {total > 1 && (
          <button
            type="button"
            onClick={irSiguiente}
            aria-label="Siguiente"
            className="absolute right-3 top-48 lg:top-1/2 lg:-translate-y-1/2 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-inverse-surface/80 text-white backdrop-blur-xs shadow-lg hover:bg-light-inverse-surface active:scale-95 transition-all cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '24px' }}
            >
              chevron_right
            </span>
          </button>
        )}

        {/* Izquierda: Escenario amplio para que la imagen luzca grande y legible */}
        <div className="lg:col-span-6 relative overflow-hidden bg-gradient-to-br from-[#001D66] via-[#0032A0] to-[#0B2259] flex items-center justify-center min-h-[360px] sm:min-h-[450px] lg:min-h-[500px]">
          {actual.imagen_url ? (
            <>
              {/* Fondo ambiental difuminado del propio afiche */}
              <img
                src={actual.imagen_url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-125 blur-3xl opacity-50 pointer-events-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#001447]/65 via-transparent to-[#001447]/25 pointer-events-none" />

              <button
                type="button"
                onClick={() => onOpenImage?.(actual)}
                title="Toca para ver el afiche en pantalla completa"
                className="group relative z-10 w-full h-full flex items-center justify-center p-2.5 sm:p-4 cursor-zoom-in"
              >
                <img
                  src={actual.imagen_url}
                  alt={actual.titulo}
                  className="max-h-[470px] w-auto max-w-full object-contain rounded-xl shadow-[0_22px_50px_rgba(0,0,0,0.45)] ring-1 ring-white/35 transition-transform duration-300 group-hover:scale-[1.015]"
                />
                <span className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-black/75 backdrop-blur-xs px-3 py-1 font-label text-xs text-white shadow-md">
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '15px' }}
                  >
                    zoom_in
                  </span>
                  Ampliar
                </span>
              </button>
            </>
          ) : (
            <div className="relative z-10 flex flex-col items-center justify-center p-8 text-center text-light-on-primary gap-3">
              <span className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: '42px' }}
                >
                  {iconoCat}
                </span>
              </span>
              <span className="font-mono text-mono-md uppercase tracking-widest text-light-on-primary-container">
                {cat}
              </span>
            </div>
          )}
        </div>

        {/* Derecha: Contenido editorial estilizado + Cuña + Anunciante y Dirección separados */}
        <div className="lg:col-span-6 p-5 sm:p-8 lg:p-9 lg:pr-14 flex flex-col justify-between gap-5 bg-light-surface-container-lowest">
          <div className="flex flex-col gap-3.5">
            {/* Etiquetas superiores */}
            <div className="flex flex-wrap items-center gap-2">
              {actual.destacado && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '14px', fontVariationSettings: "'FILL' 1" }}
                  >
                    verified
                  </span>
                  Patrocinado
                </span>
              )}
              <span
                className={`px-3 py-1 rounded-full font-label text-label-sm ${estiloCat}`}
              >
                {cat}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-mono text-xs ${
                  vigencia.porHoras
                    ? 'bg-amber-100 text-amber-950 font-bold'
                    : 'bg-light-surface-variant/70 text-light-primary font-semibold'
                }`}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: '14px' }}
                >
                  schedule
                </span>
                {vigencia.texto}
              </span>
            </div>

            {/* Título + Subtítulo más pequeño */}
            <div className="flex flex-col gap-1">
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-light-on-surface leading-tight tracking-tight">
                {actual.titulo}
              </h3>
              {actual.subtitulo && (
                <p className="font-title text-sm sm:text-base font-medium text-light-primary leading-snug">
                  {actual.subtitulo}
                </p>
              )}
            </div>

            {/* Descripción con formato (negritas, cursivas, subrayado, resaltado, listas) */}
            <TextoEstilizado
              texto={actual.descripcion}
              className="font-body text-body-md sm:text-body-lg text-light-on-surface-variant leading-relaxed"
            />

            {/* Reproductor personalizado de cuña sin descarga */}
            {actual.audio_url && (
              <div className="pt-1">
                <CunaAudioPlayer
                  anuncioId={actual.id}
                  audioUrl={actual.audio_url}
                  activeAudioId={activeAudioId}
                  onPlayCuna={onPlayCuna}
                  variant="featured"
                />
              </div>
            )}
          </div>

          {/* Pie separado: Anunciante + Dirección + Botón WhatsApp */}
          <div className="pt-4 border-t border-light-outline-variant/60 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              {actual.nombre_anunciante && (
                <span className="inline-flex items-center gap-1.5 font-label text-label-lg text-light-on-surface">
                  <span
                    className="material-symbols-outlined text-light-primary shrink-0"
                    style={{ fontSize: '17px' }}
                  >
                    storefront
                  </span>
                  <span className="truncate">{actual.nombre_anunciante}</span>
                </span>
              )}
              {actual.direccion && (
                <span className="inline-flex items-center gap-1.5 font-body text-xs sm:text-body-md text-light-on-surface-variant">
                  <span
                    className="material-symbols-outlined text-light-secondary shrink-0"
                    style={{ fontSize: '16px' }}
                  >
                    location_on
                  </span>
                  <span className="truncate">{actual.direccion}</span>
                </span>
              )}
              {publicado && (
                <span className="font-mono text-[11px] text-light-outline mt-0.5">
                  Publicado: {publicado}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {waUrl ? (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-5 py-2.5 font-label text-label-lg text-white hover:bg-emerald-700 active:scale-95 transition-all shadow-sm"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '18px' }}
                  >
                    chat
                  </span>
                  <span>Pedir por WhatsApp</span>
                </a>
              ) : (
                onSolicitarEspacio && (
                  <button
                    type="button"
                    onClick={onSolicitarEspacio}
                    className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-variant px-4 py-2 font-label text-label-sm text-light-primary hover:opacity-90 cursor-pointer"
                  >
                    <span>Anúnciate aquí</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Barra inferior de indicadores paginados */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant/60 bg-light-surface px-4 sm:px-6 py-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {anuncios.map((item, idx) => {
            const activo = idx === safeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => seleccionarSlide(idx)}
                aria-label={`Ir al anuncio ${idx + 1}: ${item.titulo}`}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-xs transition-all cursor-pointer shrink-0 ${
                  activo
                    ? 'bg-light-primary text-light-on-primary shadow-2xs'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    activo ? 'bg-on-live-signal' : 'bg-light-outline/60'
                  }`}
                />
                <span className="max-w-[140px] truncate">{item.titulo}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onSolicitarEspacio}
          className="shrink-0 font-label text-xs text-light-secondary hover:underline cursor-pointer"
        >
          + Publica tu anuncio aquí
        </button>
      </div>
    </div>
  );
}
