import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Gift,
  ImagePlus,
  Loader2,
  QrCode,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  cargarConfigYape,
  normalizarWhatsappPeru,
  registrarSaludoYape,
  subirComprobanteYape,
  YAPE_CONFIG_DEFAULT,
} from '../lib/yape';
import { cargarTarifasPublicas, formatearResumenTarifa } from '../lib/tarifas';

const MOTIVOS_SALUDO = [
  { id: 'Cumpleaños', emoji: '🎂', label: 'Cumpleaños' },
  { id: 'Saludo Especial', emoji: '💐', label: 'Saludo' },
  { id: 'Dedicatoria', emoji: '🎵', label: 'Dedicatoria' },
  { id: 'Perifoneo / Aviso', emoji: '📣', label: 'Perifoneo' },
];

export default function SaludoYapeModal({ open, onClose, session, perfil }) {
  const [configYape, setConfigYape] = useState(YAPE_CONFIG_DEFAULT);
  const [tarifasSaludo, setTarifasSaludo] = useState([]);
  const [tarifaElegida, setTarifaElegida] = useState(null);
  const [motivo, setMotivo] = useState('Cumpleaños');
  const [deParte, setDeParte] = useState(
    () =>
      perfil?.nombre ||
      session?.user?.user_metadata?.full_name ||
      session?.user?.email?.split('@')[0] ||
      ''
  );
  const [paraQuien, setParaQuien] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [monto, setMonto] = useState('');

  const [fotoFile, setFotoFile] = useState(null);
  const [fotoPreviewUrl, setFotoPreviewUrl] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [enviadoOk, setEnviadoOk] = useState(false);

  const camaraInputRef = useRef(null);
  const galeriaInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    cargarConfigYape().then((cfg) => setConfigYape(cfg));
    cargarTarifasPublicas(['saludo', 'perifoneo']).then((lista) =>
      setTarifasSaludo(lista)
    );
  }, [open]);

  useEffect(() => {
    return () => {
      if (fotoPreviewUrl) {
        URL.revokeObjectURL(fotoPreviewUrl);
      }
    };
  }, [fotoPreviewUrl]);

  if (!open) return null;

  const handleSeleccionarFoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (fotoPreviewUrl) {
      URL.revokeObjectURL(fotoPreviewUrl);
    }
    setFotoFile(file);
    setFotoPreviewUrl(URL.createObjectURL(file));
    setErrorMsg('');
  };

  const quitarFoto = () => {
    if (fotoPreviewUrl) {
      URL.revokeObjectURL(fotoPreviewUrl);
    }
    setFotoFile(null);
    setFotoPreviewUrl(null);
    if (camaraInputRef.current) camaraInputRef.current.value = '';
    if (galeriaInputRef.current) galeriaInputRef.current.value = '';
  };

  const copiarNumeroYape = async () => {
    const soloDigitos = String(configYape.numeroYape || '926832620').replace(
      /\s+/g,
      ''
    );
    try {
      await navigator.clipboard.writeText(soloDigitos);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Fallback silencioso
    }
  };

  const handleEnviar = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!deParte.trim() || !paraQuien.trim() || !mensaje.trim()) {
      setErrorMsg('Completa tu nombre, para quién es y el mensaje del saludo.');
      return;
    }

    setEnviando(true);
    try {
      let comprobanteUrl = '';
      if (fotoFile) {
        try {
          comprobanteUrl = await subirComprobanteYape(fotoFile);
        } catch {
          // Si fallara la subida por permisos temporales de storage, seguimos permitiendo abrir WhatsApp
          comprobanteUrl = '';
        }
      }

      // Guardamos respaldo en Supabase para que el Admin también lo vea en Cabina
      await registrarSaludoYape({
        user_id: session?.user?.id || null,
        motivo,
        de_parte: deParte.trim(),
        para_quien: paraQuien.trim(),
        mensaje: mensaje.trim(),
        monto: monto.trim() || configYape.precioSugerido || '',
        comprobante_url: comprobanteUrl || null,
        estado: 'pendiente',
      });

      // Armamos el mensaje para WhatsApp del dueño
      const waNumero = normalizarWhatsappPeru(configYape.whatsappDueno);
      const lineas = [
        `🎙️ *NUEVO SALUDO / PERIFONEO — RADIOPARLANTES EL RIBEREÑO*`,
        `• *Motivo:* ${motivo}`,
        ...(tarifaElegida
          ? [
              `• *Tarifa elegida:* ${tarifaElegida.nombre} (S/ ${Number(
                tarifaElegida.precio || 0
              ).toFixed(2)} · ${formatearResumenTarifa(tarifaElegida)})`,
            ]
          : []),
        `• *De parte de:* ${deParte.trim()}`,
        `• *Para:* ${paraQuien.trim()}`,
        `• *Mensaje:* ${mensaje.trim()}`,
      ];

      if (monto.trim()) {
        lineas.push(`• *Monto Yape:* S/ ${monto.trim()}`);
      }

      if (comprobanteUrl) {
        lineas.push(`• *Comprobante Yape (foto):* ${comprobanteUrl}`);
      } else if (fotoFile) {
        lineas.push(
          `• *Comprobante Yape:* (Adjunto mi foto del yapeo aquí en el chat)`
        );
      }

      const textoWa = encodeURIComponent(lineas.join('\n'));
      const urlWa = `https://wa.me/${waNumero}?text=${textoWa}`;

      window.open(urlWa, '_blank', 'noopener,noreferrer');
      setEnviadoOk(true);
    } catch (err) {
      setErrorMsg(
        err?.message || 'No se pudo procesar tu saludo. Intenta nuevamente.'
      );
    } finally {
      setEnviando(false);
    }
  };

  const resetearYcierra = () => {
    setEnviadoOk(false);
    setParaQuien('');
    setMensaje('');
    setMonto('');
    quitarFoto();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-[2px] overflow-y-auto"
      onClick={resetearYcierra}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="saludo-yape-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-lg bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant shadow-2xl flex flex-col my-auto"
      >
        {/* Cabecera estilo Yape + Radio */}
        <div className="p-5 bg-gradient-to-r from-[#742284] to-[#521363] text-white flex items-start justify-between gap-3 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-[#00D1B2] text-[#1a0921] flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </span>
            <div>
              <h2
                id="saludo-yape-title"
                className="font-headline text-headline-md leading-tight"
              >
                Saludos y Perifoneo con Yape
              </h2>
              <p className="font-body text-[13px] text-white/85">
                Cumpleaños, dedicatorias y avisos leídos en vivo.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetearYcierra}
            aria-label="Cerrar"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 flex flex-col gap-5">
          {enviadoOk ? (
            <div className="py-6 flex flex-col items-center text-center gap-4">
              <span className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-headline text-headline-md text-light-on-surface">
                  ¡Listo! Se abrió WhatsApp con tu saludo
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                  Solo presiona <strong>Enviar</strong> en WhatsApp para que
                  cabina reciba tu saludo y tu comprobante de Yape al instante.
                </p>
              </div>
              <button
                type="button"
                onClick={resetearYcierra}
                className="px-6 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors cursor-pointer"
              >
                Volver a la radio
              </button>
            </div>
          ) : (
            <>
              {/* Tarjeta QR de Yape */}
              <div className="rounded-md border border-[#742284]/25 bg-[#742284]/5 p-4 flex flex-col sm:flex-row items-center gap-4">
                <div className="shrink-0">
                  {configYape.qrUrl ? (
                    <img
                      src={configYape.qrUrl}
                      alt="Código QR de Yape"
                      className="w-36 h-36 rounded-md object-contain bg-white p-1.5 border border-[#742284]/20 shadow-xs"
                    />
                  ) : (
                    <div className="w-36 h-36 rounded-md bg-white border border-dashed border-[#742284]/40 flex flex-col items-center justify-center text-center p-3 gap-1.5">
                      <QrCode className="w-9 h-9 text-[#742284]" />
                      <span className="font-label text-[11px] text-light-on-surface-variant">
                        Yapea al número
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex-1 flex flex-col gap-2 text-center sm:text-left min-w-0">
                  <span className="self-center sm:self-start px-2.5 py-0.5 rounded-full bg-[#742284] text-white font-mono text-[11px] uppercase">
                    PASO 1 · YAPE
                  </span>
                  <p className="font-headline text-title-md text-light-on-surface">
                    {configYape.titularYape}
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="font-mono text-mono-md text-[#742284] bg-white px-3 py-1 rounded-sm border border-[#742284]/20">
                      {configYape.numeroYape}
                    </span>
                    <button
                      type="button"
                      onClick={copiarNumeroYape}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-light-surface-container hover:bg-light-surface-container-high text-light-on-surface font-label text-[12px] transition-colors cursor-pointer"
                    >
                      {copiado ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </div>
                  {configYape.precioSugerido && (
                    <p className="font-body text-[13px] text-light-on-surface-variant">
                      Aporte sugerido:{' '}
                      <strong className="text-light-on-surface">
                        {configYape.precioSugerido}
                      </strong>
                    </p>
                  )}
                  {configYape.nota && (
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      {configYape.nota}
                    </p>
                  )}
                </div>
              </div>

              {/* Tarifas de saludos y perifoneos desde BD */}
              {tarifasSaludo.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Tarifas de Saludos y Perifoneos (toca para elegir)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {tarifasSaludo.map((t) => {
                      const seleccionada = tarifaElegida?.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setTarifaElegida(seleccionada ? null : t);
                            if (!seleccionada) {
                              setMonto(Number(t.precio || 0).toFixed(2));
                            }
                          }}
                          className={`text-left p-3 rounded-sm border transition-all cursor-pointer ${
                            seleccionada
                              ? 'border-[#742284] bg-[#742284]/10 ring-1 ring-[#742284]'
                              : 'border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-light-on-surface truncate">
                              {t.nombre}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#742284] shrink-0">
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

              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-sm bg-light-error-container text-light-on-error-container text-body-md">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Formulario de saludo + foto del comprobante */}
              <form onSubmit={handleEnviar} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-light-on-surface">
                    PASO 2 · ¿Qué tipo de saludo o perifoneo es?
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MOTIVOS_SALUDO.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setMotivo(item.id)}
                        className={`px-2.5 py-2 rounded-sm border font-label text-[12px] transition-colors cursor-pointer ${
                          motivo === item.id
                            ? 'bg-light-primary text-light-on-primary border-light-primary'
                            : 'bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low'
                        }`}
                      >
                        {item.emoji} {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="saludo-de"
                      className="font-label text-label-sm text-light-on-surface"
                    >
                      De parte de *
                    </label>
                    <input
                      id="saludo-de"
                      type="text"
                      required
                      value={deParte}
                      onChange={(e) => setDeParte(e.target.value)}
                      placeholder="Ej. Familia Pérez"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="saludo-para"
                      className="font-label text-label-sm text-light-on-surface"
                    >
                      Para (destinatario) *
                    </label>
                    <input
                      id="saludo-para"
                      type="text"
                      required
                      value={paraQuien}
                      onChange={(e) => setParaQuien(e.target.value)}
                      placeholder="Ej. Doña Rosa por su cumpleaños"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="saludo-mensaje"
                    className="font-label text-label-sm text-light-on-surface"
                  >
                    Mensaje a leer al aire *
                  </label>
                  <textarea
                    id="saludo-mensaje"
                    rows={3}
                    required
                    value={mensaje}
                    onChange={(e) => setMensaje(e.target.value)}
                    placeholder="Ej. ¡Feliz cumpleaños mamá Rosa! Te desean tus hijos y nietos con mucho cariño. Por favor pongan una cumbia bonita..."
                    className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none resize-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="saludo-monto"
                    className="font-label text-label-sm text-light-on-surface"
                  >
                    Monto yapeado en soles (opcional)
                  </label>
                  <input
                    id="saludo-monto"
                    type="text"
                    value={monto}
                    onChange={(e) => setMonto(e.target.value)}
                    placeholder="Ej. 5.00"
                    className="w-full sm:w-44 rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                  />
                </div>

                {/* PASO 3: Foto o captura del comprobante */}
                <div className="flex flex-col gap-2 p-3.5 rounded-md bg-light-surface border border-light-outline-variant">
                  <span className="font-label text-label-sm text-light-on-surface">
                    PASO 3 · Foto o captura del comprobante Yape
                  </span>
                  <p className="font-body text-[12px] text-light-on-surface-variant">
                    Toma una foto desde la app o selecciona la captura de tu
                    yapeo para enviarla al WhatsApp de cabina.
                  </p>

                  {/* Inputs ocultos: uno con cámara directa y otro de galería */}
                  <input
                    ref={camaraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleSeleccionarFoto}
                    className="hidden"
                  />
                  <input
                    ref={galeriaInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleSeleccionarFoto}
                    className="hidden"
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => camaraInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-sm bg-[#742284] hover:bg-[#5c1a69] text-white font-label text-label-sm transition-colors cursor-pointer"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>Tomar foto</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => galeriaInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-sm bg-light-surface-container hover:bg-light-surface-container-high text-light-on-surface border border-light-outline-variant font-label text-label-sm transition-colors cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4 shrink-0" />
                      <span>Subir captura</span>
                    </button>
                  </div>

                  {fotoPreviewUrl && (
                    <div className="mt-2 relative rounded-sm overflow-hidden border border-light-outline-variant bg-black/5">
                      <img
                        src={fotoPreviewUrl}
                        alt="Vista previa comprobante Yape"
                        className="w-full max-h-52 object-contain bg-white"
                      />
                      <button
                        type="button"
                        onClick={quitarFoto}
                        aria-label="Quitar foto"
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 text-white hover:bg-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Botón enviar por WhatsApp */}
                <button
                  type="submit"
                  disabled={enviando}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
                >
                  {enviando ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                  <span>
                    {enviando
                      ? 'Subiendo comprobante...'
                      : 'Enviar saludo y comprobante por WhatsApp'}
                  </span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
