import { construirEnlaceWhatsApp } from '../utils/tiempoVigencia';

export default function ImagenLightboxModal({ anuncio, onClose }) {
  if (!anuncio || !anuncio.imagen_url) return null;

  const waUrl = construirEnlaceWhatsApp(anuncio.whatsapp_contacto, anuncio);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={anuncio.titulo}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-md bg-light-surface-container-lowest shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-light-outline-variant px-4 py-3">
          <div className="min-w-0">
            <h3 className="truncate font-title text-title-md text-light-on-surface">
              {anuncio.titulo}
            </h3>
            {anuncio.subtitulo && (
              <p className="truncate font-label text-xs text-light-primary">
                {anuncio.subtitulo}
              </p>
            )}
            {(anuncio.nombre_anunciante || anuncio.direccion) && (
              <p className="truncate font-mono text-mono-sm text-light-on-surface-variant">
                {[anuncio.nombre_anunciante, anuncio.direccion]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar imagen"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '20px' }}
            >
              close
            </span>
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-neutral-950 flex items-center justify-center p-2 sm:p-4">
          <img
            src={anuncio.imagen_url}
            alt={anuncio.titulo}
            className="max-h-[72dvh] w-auto max-w-full object-contain rounded-xs"
          />
        </div>

        {waUrl && (
          <div className="flex items-center justify-between gap-3 border-t border-light-outline-variant bg-light-surface px-4 py-3">
            <span className="font-body text-body-md text-light-on-surface-variant truncate">
              ¿Te interesa este anuncio?
            </span>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 font-label text-label-sm text-white hover:bg-emerald-700 transition-colors"
            >
              <span>Escribir al WhatsApp</span>
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '15px' }}
              >
                open_in_new
              </span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
