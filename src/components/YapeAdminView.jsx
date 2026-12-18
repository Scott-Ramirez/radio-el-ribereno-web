import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Gift,
  ImagePlus,
  Loader2,
  QrCode,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  cargarConfigYape,
  guardarConfigYape,
  subirImagenQrYape,
  YAPE_CONFIG_DEFAULT,
} from '../lib/yape';

export default function YapeAdminView() {
  const [config, setConfig] = useState(YAPE_CONFIG_DEFAULT);
  const [cargandoCfg, setCargandoCfg] = useState(true);
  const [guardandoCfg, setGuardandoCfg] = useState(false);
  const [subiendoQr, setSubiendoQr] = useState(false);
  const [feedbackCfg, setFeedbackCfg] = useState(null);
  const qrInputRef = useRef(null);

  const [saludos, setSaludos] = useState([]);
  const [cargandoSaludos, setCargandoSaludos] = useState(true);
  const [errorSaludos, setErrorSaludos] = useState('');

  useEffect(() => {
    cargarConfigYape().then((cfg) => {
      setConfig(cfg);
      setCargandoCfg(false);
    });
  }, []);

  const cargarSaludos = useCallback(async () => {
    setCargandoSaludos(true);
    setErrorSaludos('');
    const { data, error } = await supabase
      .from('saludos_yape')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      setErrorSaludos(
        'Aún no se ha creado la tabla "saludos_yape" en Supabase o faltan permisos. Ejecuta el SQL de migración.'
      );
      setCargandoSaludos(false);
      return;
    }

    setSaludos(data || []);
    setCargandoSaludos(false);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      cargarSaludos();
    }, 0);
    return () => window.clearTimeout(id);
  }, [cargarSaludos]);

  const handleSubirQr = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubiendoQr(true);
    setFeedbackCfg(null);
    try {
      const publicUrl = await subirImagenQrYape(file);
      const actualizada = { ...config, qrUrl: publicUrl };
      await guardarConfigYape(actualizada);
      setConfig(actualizada);
      setFeedbackCfg({
        tipo: 'ok',
        texto: 'Imagen QR de Yape actualizada y publicada.',
      });
    } catch (err) {
      setFeedbackCfg({
        tipo: 'error',
        texto: err?.message || 'No se pudo subir el QR.',
      });
    } finally {
      setSubiendoQr(false);
      if (qrInputRef.current) qrInputRef.current.value = '';
    }
  };

  const handleGuardarConfig = async (e) => {
    e.preventDefault();
    setGuardandoCfg(true);
    setFeedbackCfg(null);
    try {
      const guardado = await guardarConfigYape(config);
      setConfig(guardado);
      setFeedbackCfg({
        tipo: 'ok',
        texto: 'Datos de Yape y WhatsApp guardados correctamente.',
      });
    } catch (err) {
      setFeedbackCfg({
        tipo: 'error',
        texto: err?.message || 'Error al guardar configuración.',
      });
    } finally {
      setGuardandoCfg(false);
    }
  };

  const marcarEstadoSaludo = async (id, nuevoEstado) => {
    await supabase
      .from('saludos_yape')
      .update({ estado: nuevoEstado })
      .eq('id', id);
    cargarSaludos();
  };

  const eliminarSaludo = async (id) => {
    if (!window.confirm('¿Eliminar este registro de saludo?')) return;
    await supabase.from('saludos_yape').delete().eq('id', id);
    cargarSaludos();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Bloque 1: Configuración editable de Yape y QR */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-[#742284]/10 text-[#742284] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </span>
          <div>
            <h3 className="font-headline text-title-md text-light-on-surface">
              Configuración de QR Yape y WhatsApp de Cabina
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Los oyentes verán este QR y enviarán su comprobante al WhatsApp configurado.
            </p>
          </div>
        </div>

        {feedbackCfg && (
          <div
            className={`flex items-center gap-2 p-3 rounded-sm text-body-md ${
              feedbackCfg.tipo === 'ok'
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-light-error-container text-light-on-error-container'
            }`}
          >
            {feedbackCfg.tipo === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedbackCfg.texto}</span>
          </div>
        )}

        {cargandoCfg ? (
          <div className="py-6 flex items-center justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-light-primary" />
          </div>
        ) : (
          <form
            onSubmit={handleGuardarConfig}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Columna QR */}
            <div className="lg:col-span-4 flex flex-col items-center gap-3 p-4 rounded-md bg-light-surface border border-light-outline-variant">
              {config.qrUrl ? (
                <img
                  src={config.qrUrl}
                  alt="QR Yape actual"
                  className="w-44 h-44 rounded-md object-contain bg-white p-2 border border-light-outline-variant"
                />
              ) : (
                <div className="w-44 h-44 rounded-md bg-white border border-dashed border-[#742284]/40 flex flex-col items-center justify-center text-center p-4 gap-2">
                  <QrCode className="w-10 h-10 text-[#742284]/70" />
                  <span className="font-body text-[12px] text-light-on-surface-variant">
                    Aún no subiste tu imagen QR de Yape
                  </span>
                </div>
              )}

              <input
                ref={qrInputRef}
                type="file"
                accept="image/*"
                onChange={handleSubirQr}
                className="hidden"
              />

              <button
                type="button"
                disabled={subiendoQr}
                onClick={() => qrInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-[#742284] hover:bg-[#5c1a69] text-white font-label text-label-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {subiendoQr ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImagePlus className="w-4 h-4" />
                )}
                <span>{config.qrUrl ? 'Cambiar imagen QR' : 'Subir imagen QR'}</span>
              </button>
            </div>

            {/* Columna campos */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="font-label text-label-sm text-light-on-surface">
                  Titular de Yape
                </label>
                <input
                  type="text"
                  value={config.titularYape}
                  onChange={(e) =>
                    setConfig({ ...config, titularYape: e.target.value })
                  }
                  className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-label-sm text-light-on-surface">
                  Número Yape visible
                </label>
                <input
                  type="text"
                  value={config.numeroYape}
                  onChange={(e) =>
                    setConfig({ ...config, numeroYape: e.target.value })
                  }
                  placeholder="926 832 620"
                  className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-label-sm text-light-on-surface">
                  WhatsApp del dueño (recibe saludos)
                </label>
                <input
                  type="text"
                  value={config.whatsappDueno}
                  onChange={(e) =>
                    setConfig({ ...config, whatsappDueno: e.target.value })
                  }
                  placeholder="51926832620"
                  className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-label-sm text-light-on-surface">
                  Tarifa sugerida
                </label>
                <input
                  type="text"
                  value={config.precioSugerido}
                  onChange={(e) =>
                    setConfig({ ...config, precioSugerido: e.target.value })
                  }
                  placeholder="S/ 5.00"
                  className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
                />
              </div>

              <div className="sm:col-span-2 flex flex-col gap-1">
                <label className="font-label text-label-sm text-light-on-surface">
                  Nota o instrucciones para el oyente
                </label>
                <textarea
                  rows={2}
                  value={config.nota}
                  onChange={(e) =>
                    setConfig({ ...config, nota: e.target.value })
                  }
                  className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md outline-none focus:border-light-primary resize-none"
                />
              </div>

              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={guardandoCfg}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {guardandoCfg ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Guardar configuración Yape</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* Bloque 2: Historial de saludos recibidos */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Gift className="w-5 h-5 text-[#742284]" />
            <h3 className="font-headline text-title-md text-light-on-surface">
              Saludos y Perifoneos recibidos ({saludos.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={cargarSaludos}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-light-surface-container-low hover:bg-light-surface-container text-light-on-surface font-label text-label-sm cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Actualizar</span>
          </button>
        </div>

        {errorSaludos ? (
          <p className="text-body-md text-light-on-surface-variant p-3 rounded-sm bg-light-surface border border-light-outline-variant">
            {errorSaludos}
          </p>
        ) : cargandoSaludos ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-light-primary" />
          </div>
        ) : saludos.length === 0 ? (
          <p className="text-body-md text-light-on-surface-variant py-6 text-center">
            Aún no hay saludos registrados. Cuando los oyentes envíen uno, aparecerá aquí con su comprobante.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {saludos.map((s) => (
              <article
                key={s.id}
                className="p-4 rounded-md border border-light-outline-variant bg-light-surface flex flex-col sm:flex-row gap-4 justify-between"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#742284]/10 text-[#742284] font-label text-[11px]">
                      {s.motivo}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-[11px] ${
                        s.estado === 'leido'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {s.estado === 'leido' ? 'Leído al aire' : 'Pendiente'}
                    </span>
                    {s.monto && (
                      <span className="font-mono text-[12px] text-light-on-surface-variant">
                        Yape: {s.monto}
                      </span>
                    )}
                  </div>
                  <p className="font-label text-label-lg text-light-on-surface">
                    De: {s.de_parte} → Para: {s.para_quien}
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {s.mensaje}
                  </p>
                  {s.comprobante_url && (
                    <a
                      href={s.comprobante_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-light-primary hover:underline font-label text-label-sm mt-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Ver foto del comprobante Yape</span>
                    </a>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      marcarEstadoSaludo(
                        s.id,
                        s.estado === 'leido' ? 'pendiente' : 'leido'
                      )
                    }
                    className="px-3 py-1.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-[12px] cursor-pointer"
                  >
                    {s.estado === 'leido' ? 'Marcar pendiente' : 'Marcar leído'}
                  </button>
                  <button
                    type="button"
                    onClick={() => eliminarSaludo(s.id)}
                    className="p-2 rounded-full text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/50 cursor-pointer"
                    aria-label="Eliminar saludo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
