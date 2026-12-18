import { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Lock,
  MessageCircle,
  Pin,
  Radio,
  Send,
  X,
} from 'lucide-react';
import {
  cargarMensajesChat,
  enviarMensajeChat,
  suscribirChatRealtime,
} from '../lib/chatVivo';

const ALIAS_STORAGE_KEY = 'ribereno_chat_alias';

function colorAvatarPorNombre(nombre) {
  const colores = [
    'bg-blue-600',
    'bg-emerald-600',
    'bg-purple-600',
    'bg-amber-600',
    'bg-rose-600',
    'bg-cyan-600',
    'bg-indigo-600',
  ];
  let hash = 0;
  const texto = String(nombre || 'A');
  for (let i = 0; i < texto.length; i += 1) {
    hash = texto.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colores[Math.abs(hash) % colores.length];
}

function leerAliasLocal() {
  try {
    return window.localStorage.getItem(ALIAS_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export default function ChatEnVivoWidget({
  chatConfig,
  onConfigUpdate,
  session,
  perfil,
  esAdmin,
  onAbrirLogin,
  abiertoExterno,
  onCambiarAbierto,
  hayMiniPlayerVisible,
}) {
  const [mensajes, setMensajes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [texto, setTexto] = useState('');
  const [aliasInvitado, setAliasInvitado] = useState(() => leerAliasLocal());
  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [noLeidos, setNoLeidos] = useState(0);

  const listaRef = useRef(null);
  const abiertoRef = useRef(abiertoExterno);

  useEffect(() => {
    abiertoRef.current = abiertoExterno;
  }, [abiertoExterno]);

  // Cargar mensajes cuando el chat está activo
  useEffect(() => {
    if (!chatConfig?.activo) return undefined;
    let cancelado = false;

    cargarMensajesChat(80).then(({ mensajes: iniciales }) => {
      if (!cancelado) {
        setMensajes(iniciales);
        setCargando(false);
      }
    });

    const desuscribir = suscribirChatRealtime({
      canalId: 'chat-vivo-oyentes',
      onConfigChange: (nuevaCfg) => {
        onConfigUpdate?.(nuevaCfg);
      },
      onNuevoMensaje: (nuevo) => {
        setMensajes((prev) => {
          if (prev.some((m) => m.id === nuevo.id)) return prev;
          return [...prev.slice(-99), nuevo];
        });
        if (!abiertoRef.current) {
          setNoLeidos((n) => Math.min(99, n + 1));
        }
      },
      onMensajeEliminado: (idEliminado) => {
        setMensajes((prev) => prev.filter((m) => m.id !== idEliminado));
      },
    });

    return () => {
      cancelado = true;
      desuscribir();
    };
  }, [chatConfig?.activo, onConfigUpdate]);

  // Auto-scroll hacia abajo al llegar mensajes o al abrir el chat
  useEffect(() => {
    if (!abiertoExterno || !listaRef.current) return;
    listaRef.current.scrollTop = listaRef.current.scrollHeight;
  }, [mensajes, abiertoExterno]);

  if (!chatConfig?.activo) return null;

  const estaLogueado = Boolean(session?.user);
  const requiereLogin = Boolean(chatConfig.solo_logueados) && !estaLogueado;

  const nombreUsuario = estaLogueado
    ? perfil?.nombre ||
      session.user.user_metadata?.full_name ||
      session.user.email?.split('@')[0] ||
      'Oyente'
    : aliasInvitado.trim();

  const avatarUsuario = estaLogueado
    ? session.user.user_metadata?.avatar_url || null
    : null;

  const handleAbrir = () => {
    setNoLeidos(0);
    onCambiarAbierto(true);
  };

  const handleEnviar = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (requiereLogin) {
      onAbrirLogin?.();
      return;
    }

    if (!estaLogueado && !aliasInvitado.trim()) {
      setErrorMsg('Escribe tu nombre para participar en el chat.');
      return;
    }

    if (!texto.trim()) return;

    if (!estaLogueado) {
      try {
        window.localStorage.setItem(ALIAS_STORAGE_KEY, aliasInvitado.trim());
      } catch {
        // Ignorar
      }
    }

    setEnviando(true);
    try {
      const creado = await enviarMensajeChat({
        userId: session?.user?.id || null,
        autorNombre: nombreUsuario,
        autorAvatar: avatarUsuario,
        esAdmin,
        mensaje: texto,
      });
      setMensajes((prev) =>
        prev.some((m) => m.id === creado.id) ? prev : [...prev.slice(-99), creado]
      );
      setTexto('');
    } catch (err) {
      setErrorMsg(
        err?.message || 'No se pudo enviar tu mensaje. Intenta de nuevo.'
      );
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      {/* Botón flotante cuando está cerrado */}
      {!abiertoExterno && (
        <button
          type="button"
          onClick={handleAbrir}
          className={`fixed right-4 z-40 inline-flex items-center gap-2.5 px-4 py-3 rounded-full bg-live-signal text-on-live-signal shadow-xl hover:opacity-95 active:scale-95 transition-all cursor-pointer border-2 border-white/80 ${
            hayMiniPlayerVisible ? 'bottom-20 sm:bottom-24' : 'bottom-5'
          }`}
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
          </span>
          <MessageCircle className="w-5 h-5" />
          <span className="font-label text-label-sm">Chat en Vivo</span>
          {noLeidos > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-white text-live-signal font-mono text-[11px] font-bold">
              {noLeidos}
            </span>
          )}
        </button>
      )}

      {/* Ventana de Chat estilo YouTube Live */}
      {abiertoExterno && (
        <section
          aria-label="Chat en vivo de la radio"
          className={`fixed right-0 sm:right-4 z-50 w-full sm:w-[390px] h-[72dvh] sm:h-[520px] bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant sm:rounded-xl rounded-t-2xl shadow-2xl flex flex-col overflow-hidden ${
            hayMiniPlayerVisible ? 'bottom-0 sm:bottom-20' : 'bottom-0 sm:bottom-4'
          }`}
        >
          {/* Cabecera del Chat */}
          <div className="px-4 py-3 bg-gradient-to-r from-hero-top to-light-primary text-light-on-primary flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-live-signal text-on-live-signal font-mono text-[10px] font-bold uppercase shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                EN VIVO
              </span>
              <h3 className="font-headline text-sm font-semibold truncate">
                {chatConfig.titulo || 'Chat en Vivo'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onCambiarAbierto(false)}
              aria-label="Minimizar chat"
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mensaje fijado por Cabina (estilo YouTube Live pinned message) */}
          {chatConfig.mensaje_fijado && (
            <div className="px-3.5 py-2 bg-light-surface-variant/60 border-b border-light-outline-variant flex items-start gap-2 shrink-0">
              <Pin className="w-3.5 h-3.5 text-light-primary shrink-0 mt-0.5" />
              <p className="font-body text-[12px] text-light-on-surface leading-snug">
                {chatConfig.mensaje_fijado}
              </p>
            </div>
          )}

          {/* Lista de mensajes en tiempo real */}
          <div
            ref={listaRef}
            className="flex-1 overflow-y-auto px-3.5 py-3 flex flex-col gap-2.5 bg-light-surface"
          >
            {cargando ? (
              <div className="flex-1 flex items-center justify-center">
                <Loader2 className="w-5 h-5 animate-spin text-light-primary" />
              </div>
            ) : mensajes.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center px-4 gap-2 text-light-on-surface-variant">
                <Radio className="w-7 h-7 text-light-primary/60" />
                <p className="font-label text-label-sm text-light-on-surface">
                  ¡El chat está abierto!
                </p>
                <p className="font-body text-[12px]">
                  Sé el primero en mandar un saludo o comentar la transmisión en
                  vivo.
                </p>
              </div>
            ) : (
              mensajes.map((msg) => {
                const hora = new Date(msg.created_at).toLocaleTimeString(
                  'es-PE',
                  { hour: '2-digit', minute: '2-digit' }
                );
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 text-[13px] leading-snug ${
                      msg.es_admin
                        ? 'p-2.5 rounded-lg bg-light-primary/10 border border-light-primary/25'
                        : ''
                    }`}
                  >
                    {msg.autor_avatar ? (
                      <img
                        src={msg.autor_avatar}
                        alt={msg.autor_nombre}
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 rounded-full object-cover shrink-0 mt-0.5"
                      />
                    ) : (
                      <span
                        className={`w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          msg.es_admin
                            ? 'bg-live-signal'
                            : colorAvatarPorNombre(msg.autor_nombre)
                        }`}
                      >
                        {String(msg.autor_nombre || 'O')
                          .charAt(0)
                          .toUpperCase()}
                      </span>
                    )}

                    <div className="min-w-0 flex-1 break-words">
                      <div className="inline-flex flex-wrap items-center gap-1.5 mr-1.5">
                        <span
                          className={`font-label font-semibold ${
                            msg.es_admin
                              ? 'text-light-primary'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {msg.autor_nombre}
                        </span>
                        {msg.es_admin && (
                          <span className="px-1.5 py-0.2 rounded bg-live-signal text-white font-mono text-[9px] uppercase font-bold">
                            CABINA
                          </span>
                        )}
                        <span className="font-mono text-[10px] text-light-on-surface-variant/70">
                          {hora}
                        </span>
                      </div>
                      <span className="text-light-on-surface">
                        {msg.mensaje}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Barra inferior para escribir */}
          <div className="p-3 bg-light-surface-container-lowest border-t border-light-outline-variant shrink-0">
            {errorMsg && (
              <p className="mb-2 text-[12px] text-light-error font-medium">
                {errorMsg}
              </p>
            )}

            {requiereLogin ? (
              <button
                type="button"
                onClick={onAbrirLogin}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Inicia sesión para chatear en vivo</span>
              </button>
            ) : (
              <form onSubmit={handleEnviar} className="flex flex-col gap-2">
                {!estaLogueado && (
                  <input
                    type="text"
                    maxLength={35}
                    value={aliasInvitado}
                    onChange={(e) => setAliasInvitado(e.target.value)}
                    placeholder="Tu nombre (o inicia sesión)"
                    className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3 py-1.5 text-[13px] outline-none focus:border-light-primary"
                  />
                )}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={400}
                    value={texto}
                    onChange={(e) => setTexto(e.target.value)}
                    placeholder="Escribe un mensaje en vivo..."
                    className="flex-1 rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface px-3.5 py-2 text-[13px] outline-none focus:border-light-primary"
                  />
                  <button
                    type="submit"
                    disabled={enviando || !texto.trim()}
                    aria-label="Enviar mensaje"
                    className="shrink-0 w-9 h-9 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {enviando ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      )}
    </>
  );
}
