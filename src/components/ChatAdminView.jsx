import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageCircle,
  Power,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import {
  actualizarConfigChat,
  cargarConfigChat,
  cargarMensajesChat,
  CHAT_CONFIG_DEFAULT,
  eliminarMensajeChat,
  enviarMensajeChat,
  limpiarTodoElChat,
  suscribirChatRealtime,
} from '../lib/chatVivo';

export default function ChatAdminView({ session, onChatEstadoCambio }) {
  const [config, setConfig] = useState(CHAT_CONFIG_DEFAULT);
  const [tablaDisponible, setTablaDisponible] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [mensajes, setMensajes] = useState([]);
  const [respuesta, setRespuesta] = useState('');
  const [enviando, setEnviando] = useState(false);
  const listaRef = useRef(null);

  useEffect(() => {
    let cancelado = false;

    Promise.all([cargarConfigChat(), cargarMensajesChat(100)]).then(
      ([resCfg, resMsgs]) => {
        if (cancelado) return;
        setConfig(resCfg.config);
        setTablaDisponible(resCfg.tablaDisponible);
        setMensajes(resMsgs.mensajes || []);
        setCargando(false);
        onChatEstadoCambio?.(resCfg.config);
      }
    );

    const desuscribir = suscribirChatRealtime({
      canalId: 'chat-vivo-admin',
      onConfigChange: (nuevaCfg) => {
        setConfig(nuevaCfg);
        onChatEstadoCambio?.(nuevaCfg);
      },
      onNuevoMensaje: (nuevo) => {
        setMensajes((prev) => {
          if (prev.some((m) => m.id === nuevo.id)) return prev;
          return [...prev.slice(-149), nuevo];
        });
      },
      onMensajeEliminado: (idEliminado) => {
        setMensajes((prev) => prev.filter((m) => m.id !== idEliminado));
      },
    });

    return () => {
      cancelado = true;
      desuscribir();
    };
  }, [onChatEstadoCambio]);

  useEffect(() => {
    if (!listaRef.current) return;
    listaRef.current.scrollTop = listaRef.current.scrollHeight;
  }, [mensajes]);

  const toggleChatActivo = async () => {
    setGuardando(true);
    setFeedback(null);
    try {
      const actualizado = await actualizarConfigChat({
        ...config,
        activo: !config.activo,
      });
      setConfig(actualizado);
      setTablaDisponible(true);
      onChatEstadoCambio?.(actualizado);
      setFeedback({
        tipo: 'ok',
        texto: actualizado.activo
          ? '¡Chat en Vivo ACTIVADO! Ahora aparece en la pantalla de todos los oyentes.'
          : 'Chat en Vivo desactivado. Ya se ocultó de la web pública.',
      });
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto:
          err?.message ||
          'No se pudo actualizar. Verifica que ejecutaste el SQL de migración en Supabase.',
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleGuardarAjustes = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setFeedback(null);
    try {
      const actualizado = await actualizarConfigChat(config);
      setConfig(actualizado);
      onChatEstadoCambio?.(actualizado);
      setFeedback({
        tipo: 'ok',
        texto: 'Ajustes del chat guardados y sincronizados en tiempo real.',
      });
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto: err?.message || 'Error al guardar configuración del chat.',
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleResponderComoCabina = async (e) => {
    e.preventDefault();
    if (!respuesta.trim()) return;
    setEnviando(true);
    try {
      const creado = await enviarMensajeChat({
        userId: session?.user?.id || null,
        autorNombre: 'Cabina El Ribereño',
        autorAvatar: '/pwa-192x192.png',
        esAdmin: true,
        mensaje: respuesta,
      });
      setMensajes((prev) =>
        prev.some((m) => m.id === creado.id) ? prev : [...prev, creado]
      );
      setRespuesta('');
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto: err?.message || 'No se pudo enviar el mensaje.',
      });
    } finally {
      setEnviando(false);
    }
  };

  const handleEliminarMensaje = async (id) => {
    try {
      await eliminarMensajeChat(id);
      setMensajes((prev) => prev.filter((m) => m.id !== id));
    } catch {
      // Ignorar
    }
  };

  const handleLimpiarChat = async () => {
    if (
      !window.confirm(
        '¿Vaciar todos los mensajes del chat para iniciar un nuevo programa?'
      )
    ) {
      return;
    }
    try {
      await limpiarTodoElChat();
      setMensajes([]);
      setFeedback({ tipo: 'ok', texto: 'Historial del chat limpiado.' });
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto: err?.message || 'No se pudo limpiar el chat.',
      });
    }
  };

  if (cargando) {
    return (
      <div className="py-12 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-light-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {!tablaDisponible && (
        <div className="p-4 rounded-md bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-body-md">
            <p className="font-semibold">
              Falta ejecutar el SQL de migración en Supabase
            </p>
            <p className="text-[13px] mt-0.5">
              Ejecuta <code>supabase/migracion_usuarios_yape.sql</code> en el
              SQL Editor de Supabase para crear las tablas{' '}
              <code>chat_config</code>, <code>chat_mensajes</code> y{' '}
              <code>saludos_yape</code>.
            </p>
          </div>
        </div>
      )}

      {/* Interruptor Maestro ON / OFF */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span
            className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
              config.activo
                ? 'bg-live-signal text-white shadow-sm'
                : 'bg-light-surface-container text-light-on-surface-variant'
            }`}
          >
            <Power className="w-6 h-6" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-headline text-title-md text-light-on-surface">
                Chat en Vivo {config.activo ? 'ACTIVADO' : 'APAGADO'}
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                  config.activo
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-light-surface-container text-light-on-surface-variant'
                }`}
              >
                {config.activo ? 'EN LÍNEA' : 'OCULTO'}
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Solo se muestra en la web y app cuando tú lo enciendes desde aquí.
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={guardando}
          onClick={toggleChatActivo}
          className={`shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 ${
            config.activo
              ? 'bg-light-error-container text-light-on-error-container hover:opacity-90'
              : 'bg-live-signal text-white hover:opacity-95'
          }`}
        >
          {guardando ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Power className="w-4 h-4" />
          )}
          <span>
            {config.activo ? 'Desactivar Chat' : 'Activar Chat en Vivo'}
          </span>
        </button>
      </section>

      {feedback && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-sm text-body-md ${
            feedback.tipo === 'ok'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-light-error-container text-light-on-error-container'
          }`}
        >
          {feedback.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.texto}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: Configuración */}
        <form
          onSubmit={handleGuardarAjustes}
          className="lg:col-span-5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-5 flex flex-col gap-4"
        >
          <h4 className="font-headline text-title-md text-light-on-surface">
            Ajustes de la sala
          </h4>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface">
              Título del chat
            </label>
            <input
              type="text"
              value={config.titulo}
              onChange={(e) => setConfig({ ...config, titulo: e.target.value })}
              className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface">
              Mensaje fijado arriba (opcional)
            </label>
            <textarea
              rows={3}
              value={config.mensaje_fijado}
              onChange={(e) =>
                setConfig({ ...config, mensaje_fijado: e.target.value })
              }
              placeholder="Ej. ¡Dejen sus saludos y pedidos musicales para leerlos al aire!"
              className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-2 text-body-md outline-none focus:border-light-primary resize-none"
            />
          </div>

          <label className="flex items-center justify-between gap-3 p-3 rounded-sm bg-light-surface border border-light-outline-variant cursor-pointer">
            <div>
              <p className="font-label text-label-sm text-light-on-surface">
                Solo usuarios con cuenta
              </p>
              <p className="font-body text-[12px] text-light-on-surface-variant">
                Si lo apagas, cualquiera puede escribir poniendo su nombre.
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(config.solo_logueados)}
              onChange={(e) =>
                setConfig({ ...config, solo_logueados: e.target.checked })
              }
              className="w-4 h-4 accent-light-primary"
            />
          </label>

          <button
            type="submit"
            disabled={guardando}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>Guardar ajustes</span>
          </button>
        </form>

        {/* Columna derecha: Bandeja en vivo y moderación */}
        <div className="lg:col-span-7 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col overflow-hidden h-[480px]">
          <div className="px-4 py-3 bg-light-surface border-b border-light-outline-variant flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-light-primary" />
              <h4 className="font-headline text-sm font-semibold text-light-on-surface">
                Bandeja en Vivo ({mensajes.length})
              </h4>
            </div>
            {mensajes.length > 0 && (
              <button
                type="button"
                onClick={handleLimpiarChat}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-[11px] hover:opacity-90 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Limpiar chat</span>
              </button>
            )}
          </div>

          <div
            ref={listaRef}
            className="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5 bg-light-surface/60"
          >
            {mensajes.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-light-on-surface-variant gap-1.5">
                <MessageCircle className="w-7 h-7 opacity-40" />
                <p className="font-body text-body-md">
                  Aún no hay mensajes en el chat.
                </p>
              </div>
            ) : (
              mensajes.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start justify-between gap-3 p-2.5 rounded-md border ${
                    msg.es_admin
                      ? 'bg-light-primary/10 border-light-primary/25'
                      : 'bg-light-surface-container-lowest border-light-outline-variant/70'
                  }`}
                >
                  <div className="min-w-0 flex-1 text-[13px]">
                    <div className="flex items-center gap-1.5">
                      <span className="font-label font-semibold text-light-on-surface">
                        {msg.autor_nombre}
                      </span>
                      {msg.es_admin && (
                        <span className="px-1.5 py-0.2 rounded bg-live-signal text-white font-mono text-[9px] font-bold uppercase">
                          CABINA
                        </span>
                      )}
                      <span className="font-mono text-[10px] text-light-on-surface-variant">
                        {new Date(msg.created_at).toLocaleTimeString('es-PE', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-light-on-surface-variant mt-0.5 break-words">
                      {msg.mensaje}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEliminarMensaje(msg.id)}
                    aria-label="Eliminar mensaje"
                    className="p-1.5 rounded-full text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container/50 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleResponderComoCabina}
            className="p-3 border-t border-light-outline-variant bg-light-surface-container-lowest flex items-center gap-2"
          >
            <input
              type="text"
              maxLength={400}
              value={respuesta}
              onChange={(e) => setRespuesta(e.target.value)}
              placeholder="Responder como Cabina El Ribereño..."
              className="flex-1 rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface px-3.5 py-2 text-[13px] outline-none focus:border-light-primary"
            />
            <button
              type="submit"
              disabled={enviando || !respuesta.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm cursor-pointer disabled:opacity-50"
            >
              {enviando ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>Enviar</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
