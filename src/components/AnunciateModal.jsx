import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Tag } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cargarTarifasPublicas, formatearResumenTarifa } from '../lib/tarifas';

export default function AnunciateModal({ open, onClose }) {
  const [businessName, setBusinessName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [tarifas, setTarifas] = useState([]);
  const [tarifaElegida, setTarifaElegida] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    cargarTarifasPublicas(['anuncio', 'perifoneo']).then((lista) => {
      setTarifas(lista);
    });
  }, [open]);

  if (!open) return null;

  const handleClose = () => {
    if (enviando) return;
    setSubmitted(false);
    setErrorMsg('');
    setBusinessName('');
    setContactPhone('');
    setMensaje('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!businessName.trim() || !contactPhone.trim()) {
      setErrorMsg('Ingresa el nombre de tu negocio y tu teléfono o WhatsApp.');
      return;
    }

    setEnviando(true);
    try {
      const resumenPlan = tarifaElegida
        ? `[Plan elegido: ${tarifaElegida.nombre} — S/ ${Number(
            tarifaElegida.precio || 0
          ).toFixed(2)} (${formatearResumenTarifa(tarifaElegida)})]`
        : '';
      const mensajeFinal = [resumenPlan, mensaje.trim()]
        .filter(Boolean)
        .join('\n');

      const { error } = await supabase.from('solicitudes_anuncio').insert({
        nombre_negocio: businessName.trim(),
        telefono: contactPhone.trim(),
        mensaje: mensajeFinal || null,
        estado: 'pendiente',
      });

      if (error) {
        throw error;
      }

      setSubmitted(true);
    } catch (err) {
      setErrorMsg(
        err?.message ||
          'No se pudo registrar tu solicitud en este momento. Intenta nuevamente.'
      );
    } finally {
      setEnviando(false);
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
            {errorMsg && (
              <div className="flex items-start gap-2 rounded-sm border border-light-error/30 bg-light-error-container p-3 font-body text-body-md text-light-on-error-container">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {tarifas.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
                  <Tag className="w-4 h-4 text-light-primary" />
                  <span>Tarifario disponible (toca un plan opcionalmente)</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {tarifas.map((t) => {
                    const activo = tarifaElegida?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTarifaElegida(activo ? null : t)}
                        className={`text-left p-3 rounded-sm border transition-all cursor-pointer ${
                          activo
                            ? 'border-light-primary bg-light-surface-variant/60 ring-1 ring-light-primary'
                            : 'border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-label text-label-sm text-light-on-surface truncate">
                            {t.nombre}
                          </span>
                          <span className="font-mono text-xs font-bold text-light-primary shrink-0">
                            S/ {Number(t.precio || 0).toFixed(2)}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-light-on-surface-variant mt-0.5">
                          {formatearResumenTarifa(t)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="business-name"
                className="font-label text-label-lg text-light-on-surface"
              >
                Nombre del negocio o marca *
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
                Teléfono o WhatsApp *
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

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="ad-details"
                className="font-label text-label-lg text-light-on-surface"
              >
                ¿Qué deseas anunciar? (opcional)
              </label>
              <textarea
                id="ad-details"
                rows={3}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                placeholder="Ej. Banner web y cuña de perifoneo por 7 días para promoción de fin de semana..."
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm">
              <button
                type="button"
                onClick={handleClose}
                disabled={enviando}
                className="px-gutter-lg py-2.5 rounded-full bg-light-surface-container-low text-light-on-surface font-label text-label-lg hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={enviando}
                className="inline-flex items-center gap-2 px-gutter-lg py-2.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors disabled:opacity-60 cursor-pointer"
              >
                {enviando && <Loader2 className="h-4 w-4 animate-spin" />}
                {enviando ? 'Enviando...' : 'Enviar solicitud'}
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-gutter-md">
            <div className="flex items-start gap-2.5 p-gutter-md rounded-sm border border-emerald-300 bg-emerald-50 text-emerald-900 font-body text-body-md">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
              <span>
                ¡Solicitud enviada con éxito para{' '}
                <strong>{businessName}</strong>! Nuestro equipo de cabina se
                comunicará al <strong>{contactPhone}</strong> muy pronto.
              </span>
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
