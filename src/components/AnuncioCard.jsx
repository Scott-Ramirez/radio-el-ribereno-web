import { ESTILOS_CATEGORIA, ICONO_CATEGORIA } from '../constants/categorias';
import {
  construirEnlaceWhatsApp,
  formatearEstadoVigencia,
} from '../utils/tiempoVigencia';
import TextoEstilizado from '../utils/textoEstilizado';
import CunaAudioPlayer from './CunaAudioPlayer';

export default function AnuncioCard({
  anuncio,
  ahoraMs,
  activeAudioId,
  onPlayCuna,
  onOpenImage,
}) {
  const waUrl = construirEnlaceWhatsApp(anuncio.whatsapp_contacto, anuncio);
  const cat = anuncio.categoria || 'General';
  const estiloCat = ESTILOS_CATEGORIA[cat] || ESTILOS_CATEGORIA.General;
  const iconoCat = ICONO_CATEGORIA[cat] || 'campaign';
  const vigencia = formatearEstadoVigencia(anuncio.fecha_fin, ahoraMs);
  const esComunicado = cat === 'Comunicado';

  return (
    <article
      className={`group h-full flex flex-col justify-between rounded-md bg-light-surface-container-lowest overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-10px_rgba(0,55,176,0.16)] ${
        esComunicado
          ? 'border-2 border-live-signal/40 shadow-xs'
          : anuncio.destacado
            ? 'border border-light-primary/35 ring-1 ring-light-primary/10 shadow-xs'
            : 'border border-light-outline-variant/80'
      }`}
    >
      <div>
        {/* Cabecera visual: Afiche grande con fondo ambiental difuminado o franja de categoría */}
        {anuncio.imagen_url ? (
          <button
            type="button"
            onClick={() => onOpenImage?.(anuncio)}
            title="Toca para ver el afiche completo"
            className="relative block w-full h-64 overflow-hidden bg-gradient-to-br from-[#002275] to-light-primary cursor-zoom-in"
          >
            <img
              src={anuncio.imagen_url}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover scale-125 blur-xl opacity-45 pointer-events-none"
            />
            <div className="relative z-10 w-full h-full flex items-center justify-center p-2">
              <img
                src={anuncio.imagen_url}
                alt={anuncio.titulo}
                loading="lazy"
                className="max-h-full w-auto max-w-full object-contain rounded-xs shadow-lg ring-1 ring-white/25 transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>

            <span className="absolute bottom-2.5 right-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-light-inverse-surface/80 backdrop-blur-xs px-2.5 py-0.5 font-label text-[11px] text-white">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '13px' }}
              >
                zoom_in
              </span>
              Ampliar
            </span>
          </button>
        ) : (
          <div
            className={`px-4 py-3 flex items-center justify-between gap-2 ${
              esComunicado
                ? 'bg-gradient-to-r from-live-signal to-light-secondary text-on-live-signal'
                : 'bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '20px' }}
              >
                {iconoCat}
              </span>
              <span className="font-label text-label-sm uppercase tracking-wide">
                {cat}
              </span>
            </div>
            <span className="font-mono text-[11px] opacity-90">
              {vigencia.corto || vigencia.texto}
            </span>
          </div>
        )}

        {/* Contenido de la tarjeta */}
        <div className="p-4 sm:p-gutter-md flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {anuncio.destacado && (
                <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                  Patrocinado
                </span>
              )}
              <span
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${estiloCat}`}
              >
                {cat}
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[11px] ${
                vigencia.porHoras
                  ? 'bg-amber-100 text-amber-950 font-bold'
                  : 'bg-light-surface text-light-on-surface-variant'
              }`}
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '13px' }}
              >
                schedule
              </span>
              {vigencia.corto || vigencia.texto}
            </span>
          </div>

          <div className="flex flex-col gap-0.5">
            <h3 className="font-title text-title-md text-light-on-surface leading-snug">
              {anuncio.titulo}
            </h3>
            {anuncio.subtitulo && (
              <p className="font-label text-xs text-light-primary leading-snug">
                {anuncio.subtitulo}
              </p>
            )}
          </div>

          <TextoEstilizado
            texto={anuncio.descripcion}
            className="font-body text-body-md text-light-on-surface-variant leading-relaxed"
          />

          {/* Reproductor personalizado de cuña radial sin descarga */}
          {anuncio.audio_url && (
            <div className="pt-1">
              <CunaAudioPlayer
                anuncioId={anuncio.id}
                audioUrl={anuncio.audio_url}
                activeAudioId={activeAudioId}
                onPlayCuna={onPlayCuna}
                variant="card"
              />
            </div>
          )}
        </div>
      </div>

      {/* Pie con Anunciante + Dirección separados y acceso directo a WhatsApp */}
      <footer className="px-4 sm:px-gutter-md py-3 border-t border-light-outline-variant/60 bg-light-surface/70 flex items-end justify-between gap-2">
        <div className="flex flex-col gap-0.5 min-w-0 flex-1">
          {anuncio.nombre_anunciante && (
            <span className="inline-flex items-center gap-1 font-label text-xs text-light-on-surface truncate">
              <span
                className="material-symbols-outlined text-light-primary shrink-0"
                style={{ fontSize: '15px' }}
              >
                storefront
              </span>
              <span className="truncate">{anuncio.nombre_anunciante}</span>
            </span>
          )}
          {anuncio.direccion ? (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-light-on-surface-variant truncate">
              <span
                className="material-symbols-outlined text-light-secondary shrink-0"
                style={{ fontSize: '14px' }}
              >
                location_on
              </span>
              <span className="truncate">{anuncio.direccion}</span>
            </span>
          ) : (
            !anuncio.nombre_anunciante && (
              <span className="font-mono text-[11px] text-light-on-surface-variant">
                {vigencia.texto}
              </span>
            )
          )}
        </div>

        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 font-label text-label-sm text-white hover:bg-emerald-700 active:scale-95 transition-all shadow-2xs"
          >
            <span>WhatsApp</span>
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '14px' }}
              aria-hidden="true"
            >
              open_in_new
            </span>
          </a>
        ) : (
          <span className="shrink-0 font-mono text-[11px] text-light-on-surface-variant">
            Aviso activo
          </span>
        )}
      </footer>
    </article>
  );
}
