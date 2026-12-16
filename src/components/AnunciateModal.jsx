import { useState } from 'react';

export default function AnunciateModal({ open, onClose }) {
  const [businessName, setBusinessName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleClose = () => {
    setSubmitted(false);
    setBusinessName('');
    setContactPhone('');
    onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);

    // Si se configuró VITE_STATION_WHATSAPP en .env, abre también WhatsApp directo con la cabina
    const stationWa = import.meta.env.VITE_STATION_WHATSAPP;
    if (stationWa) {
      const cleanStation = String(stationWa).replace(/\D/g, '');
      if (cleanStation) {
        const msg = `Hola Radioparlantes el Ribereño, soy de "${businessName}" (${contactPhone}) y deseo información para anunciar en la radio y web.`;
        window.open(
          `https://wa.me/${cleanStation}?text=${encodeURIComponent(msg)}`,
          '_blank',
          'noopener,noreferrer'
        );
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-light-inverse-surface/60 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-lg shadow-2xl"
      >
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2
              id="modal-title"
              className="font-headline text-headline-md text-light-on-surface"
            >
              Publicita en Radioparlantes el Ribereño
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Déjanos tus datos y coordinaremos tu banner web y cuña de
              perifoneo en vivo.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar ventana"
            className="p-2 rounded-full text-light-on-surface-variant hover:bg-light-surface-container transition-colors cursor-pointer"
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: '22px' }}
            >
              close
            </span>
          </button>
        </div>

        {!submitted ? (
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-gutter-md"
          >
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="business-name"
                className="font-label text-label-lg text-light-on-surface"
              >
                Nombre del negocio o marca
              </label>
              <input
                id="business-name"
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Ej. Ferretería El Puerto"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="contact-phone"
                className="font-label text-label-lg text-light-on-surface"
              >
                Teléfono o WhatsApp
              </label>
              <input
                id="contact-phone"
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Ej. 984 000 123"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
              <button
                type="button"
                onClick={handleClose}
                className="px-gutter-lg py-2.5 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-lg hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-gutter-lg py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
              >
                Enviar solicitud
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            <div className="p-gutter-md rounded-sm bg-light-secondary-container text-light-on-secondary-container font-body text-body-md">
              Solicitud registrada para <strong>{businessName}</strong>.
              Acércate a cabina o nuestro equipo comercial se comunicará al{' '}
              <strong>{contactPhone}</strong> hoy mismo.
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="px-gutter-lg py-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
