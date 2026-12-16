export default function InstallPwaModal({ open, isIOS, onClose }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-inverse-surface/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-pwa-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="El Ribereño"
              className="w-12 h-12 rounded-xl object-contain bg-light-primary p-1 shadow-xs shrink-0"
            />
            <div>
              <h2
                id="install-pwa-title"
                className="font-headline text-headline-md text-light-on-surface"
              >
                Instalar El Ribereño
              </h2>
              <p className="font-body text-xs text-light-on-surface-variant">
                Acceso directo en tu pantalla de inicio
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-1.5 rounded-full text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '21px' }}
            >
              close
            </span>
          </button>
        </div>

        {isIOS ? (
          <ol className="flex flex-col gap-3 rounded-md bg-light-surface border border-light-outline-variant p-4 font-body text-body-md text-light-on-surface">
            <li className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-light-primary text-xs font-bold text-white">
                1
              </span>
              <span>
                Toca el botón <strong>Compartir</strong> en la barra de Safari.
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-light-primary text-xs font-bold text-white">
                2
              </span>
              <span>
                Selecciona <strong>&ldquo;Agregar a inicio&rdquo;</strong>.
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-light-primary text-xs font-bold text-white">
                3
              </span>
              <span>
                Pulsa <strong>Agregar</strong> para instalar la app oficial.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="flex flex-col gap-3 rounded-md bg-light-surface border border-light-outline-variant p-4 font-body text-body-md text-light-on-surface">
            <li className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-light-primary text-xs font-bold text-white">
                1
              </span>
              <span>
                Toca el menú <strong>⋮</strong> (arriba a la derecha en tu
                navegador).
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-light-primary text-xs font-bold text-white">
                2
              </span>
              <span>
                Elige <strong>&ldquo;Instalar aplicación&rdquo;</strong> o{' '}
                <strong>&ldquo;Agregar a la pantalla principal&rdquo;</strong>.
              </span>
            </li>
          </ol>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-light-primary px-6 py-2.5 font-label text-label-lg text-white hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
