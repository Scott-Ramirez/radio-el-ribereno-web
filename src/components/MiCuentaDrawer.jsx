import { useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  Gift,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  Newspaper,
  Palette,
  Radio,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { TEMAS_APP } from '../lib/temas';

export default function MiCuentaDrawer({
  open,
  onClose,
  session,
  perfil,
  esAdmin,
  temaActivo,
  onCambiarTema,
  pushSuscrito,
  pushLoading,
  onActivarPush,
  onCambiarPreferenciaPush,
  onAbrirSaludoYape,
  onAbrirLogin,
  onIrAdmin,
  onCerrarSesion,
  tabInicial = 'colores',
}) {
  const [tab, setTab] = useState(tabInicial);
  const [guardandoPref, setGuardandoPref] = useState(false);

  if (!open) return null;

  const estaLogueado = Boolean(session?.user);
  const nombreUsuario =
    perfil?.nombre ||
    session?.user?.user_metadata?.full_name ||
    session?.user?.email?.split('@')[0] ||
    'Invitado';
  const avatarUrl = session?.user?.user_metadata?.avatar_url;

  const notifEnVivo = estaLogueado ? perfil?.notif_en_vivo ?? true : true;
  const notifAnuncios = estaLogueado ? perfil?.notif_anuncios ?? true : false;
  const notifNovedades = estaLogueado ? perfil?.notif_novedades ?? true : false;

  const handleTogglePref = async (campo, nuevoValor) => {
    if (!estaLogueado) {
      onAbrirLogin();
      return;
    }
    setGuardandoPref(true);
    try {
      await onCambiarPreferenciaPush(campo, nuevoValor);
    } finally {
      setGuardandoPref(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Mi Cuenta y Preferencias"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-light-surface-container-lowest text-light-on-surface border-l border-light-outline-variant shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Cabecera del perfil */}
        <div className="p-5 bg-gradient-to-r from-hero-top to-light-primary text-light-on-primary flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={nombreUsuario}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover border-2 border-white/60 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-white/15 border border-white/30 flex items-center justify-center font-headline text-title-md shrink-0">
                {String(nombreUsuario).charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-headline text-title-md truncate">
                {nombreUsuario}
              </p>
              <p className="font-mono text-[11px] text-light-on-primary-container truncate">
                {estaLogueado
                  ? esAdmin
                    ? 'ADMINISTRADOR · CABINA'
                    : session.user.email
                  : 'MODO INVITADO'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pestañas */}
        <div className="grid grid-cols-3 p-2 gap-1 bg-light-surface border-b border-light-outline-variant">
          <button
            type="button"
            onClick={() => setTab('colores')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-sm font-label text-label-sm transition-colors cursor-pointer ${
              tab === 'colores'
                ? 'bg-light-primary text-light-on-primary shadow-2xs'
                : 'text-light-on-surface-variant hover:bg-light-surface-container'
            }`}
          >
            <Palette className="w-4 h-4 shrink-0" />
            <span>Colores</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('alertas')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-sm font-label text-label-sm transition-colors cursor-pointer ${
              tab === 'alertas'
                ? 'bg-light-primary text-light-on-primary shadow-2xs'
                : 'text-light-on-surface-variant hover:bg-light-surface-container'
            }`}
          >
            <BellRing className="w-4 h-4 shrink-0" />
            <span>Alertas</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('saludos')}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 rounded-sm font-label text-label-sm transition-colors cursor-pointer ${
              tab === 'saludos'
                ? 'bg-light-primary text-light-on-primary shadow-2xs'
                : 'text-light-on-surface-variant hover:bg-light-surface-container'
            }`}
          >
            <Gift className="w-4 h-4 shrink-0" />
            <span>Saludos</span>
          </button>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {/* TAB 1: COLORES */}
          {tab === 'colores' && (
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="font-headline text-title-md text-light-on-surface">
                  Personaliza los colores de la app
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                  {estaLogueado
                    ? 'Elige el estilo que más te guste. Se guarda en tu cuenta automáticamente.'
                    : 'Inicia sesión gratis para guardar tu tema favorito en todos tus dispositivos.'}
                </p>
              </div>

              {!estaLogueado && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAbrirLogin();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Iniciar sesión para desbloquear colores</span>
                </button>
              )}

              <div className="flex flex-col gap-2.5">
                {TEMAS_APP.map((tema) => {
                  const seleccionado = temaActivo === tema.id;
                  const bloqueado = !estaLogueado && tema.id !== 'ribereno';

                  return (
                    <button
                      key={tema.id}
                      type="button"
                      onClick={() => {
                        if (bloqueado) {
                          onClose();
                          onAbrirLogin();
                          return;
                        }
                        onCambiarTema(tema.id);
                      }}
                      className={`w-full text-left p-3.5 rounded-md border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        seleccionado
                          ? 'border-light-primary bg-light-surface-variant/40 ring-1 ring-light-primary'
                          : 'border-light-outline-variant bg-light-surface hover:bg-light-surface-container-low'
                      } ${bloqueado ? 'opacity-70' : ''}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex items-center -space-x-1.5 shrink-0">
                          {tema.muestra.map((hex, i) => (
                            <span
                              key={i}
                              className="w-6 h-6 rounded-full border-2 border-white shadow-xs"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <div className="min-w-0">
                          <p className="font-label text-label-lg text-light-on-surface truncate">
                            {tema.nombre}
                          </p>
                          <p className="font-body text-[12px] text-light-on-surface-variant truncate">
                            {tema.descripcion}
                          </p>
                        </div>
                      </div>

                      {bloqueado ? (
                        <Lock className="w-4 h-4 text-light-on-surface-variant shrink-0" />
                      ) : seleccionado ? (
                        <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: ALERTAS / NOTIFICACIONES */}
          {tab === 'alertas' && (
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="font-headline text-title-md text-light-on-surface">
                  Centro de Notificaciones
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
                  {estaLogueado
                    ? 'Elige exactamente qué avisos quieres recibir en este dispositivo.'
                    : 'Como invitado solo puedes recibir alertas cuando estamos En Vivo. Inicia sesión para recibir también anuncios y novedades.'}
                </p>
              </div>

              {/* Estado del permiso Push */}
              <div className="p-4 rounded-md bg-light-surface border border-light-outline-variant flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      pushSuscrito
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-light-primary/10 text-light-primary'
                    }`}
                  >
                    {pushSuscrito ? (
                      <BellRing className="w-5 h-5" />
                    ) : (
                      <Bell className="w-5 h-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-light-on-surface">
                      {pushSuscrito
                        ? 'Alertas activas en este dispositivo'
                        : 'Notificaciones desactivadas'}
                    </p>
                    <p className="font-body text-[12px] text-light-on-surface-variant">
                      {pushSuscrito
                        ? 'Recibirás avisos según tus preferencias.'
                        : 'Actívalas con un toque para no perderte nada.'}
                    </p>
                  </div>
                </div>

                {!pushSuscrito && (
                  <button
                    type="button"
                    disabled={pushLoading}
                    onClick={onActivarPush}
                    className="shrink-0 px-3.5 py-2 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {pushLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Activar'
                    )}
                  </button>
                )}
              </div>

              {/* Interruptores granulares */}
              <div className="flex flex-col gap-2.5">
                {/* 1. En Vivo (Disponible para todos) */}
                <div className="p-3.5 rounded-md border border-light-outline-variant bg-light-surface flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Radio className="w-5 h-5 text-live-signal shrink-0 mt-0.5" />
                    <div>
                      <p className="font-label text-label-lg text-light-on-surface">
                        Radio En Vivo
                      </p>
                      <p className="font-body text-[12px] text-light-on-surface-variant">
                        Aviso cuando inicia la transmisión o perifoneo directo.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifEnVivo}
                    disabled={!estaLogueado || guardandoPref}
                    onClick={() =>
                      handleTogglePref('notif_en_vivo', !notifEnVivo)
                    }
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                      notifEnVivo ? 'bg-light-primary' : 'bg-light-outline-variant'
                    } ${!estaLogueado ? 'opacity-80 cursor-default' : 'cursor-pointer'}`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        notifEnVivo ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 2. Nuevos Anuncios (Solo logueados) */}
                <div
                  className={`p-3.5 rounded-md border border-light-outline-variant bg-light-surface flex items-center justify-between gap-3 ${
                    !estaLogueado ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Megaphone className="w-5 h-5 text-light-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-label text-label-lg text-light-on-surface">
                          Nuevos Anuncios y Ofertas
                        </p>
                        {!estaLogueado && (
                          <Lock className="w-3.5 h-3.5 text-light-on-surface-variant" />
                        )}
                      </div>
                      <p className="font-body text-[12px] text-light-on-surface-variant">
                        Entérate al instante cuando se publique un anuncio o promoción local.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifAnuncios}
                    disabled={guardandoPref}
                    onClick={() =>
                      handleTogglePref('notif_anuncios', !notifAnuncios)
                    }
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                      notifAnuncios ? 'bg-light-primary' : 'bg-light-outline-variant'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        notifAnuncios ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* 3. Noticias y Actividad de la Web (Solo logueados) */}
                <div
                  className={`p-3.5 rounded-md border border-light-outline-variant bg-light-surface flex items-center justify-between gap-3 ${
                    !estaLogueado ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Newspaper className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-label text-label-lg text-light-on-surface">
                          Noticias y Actividad Web
                        </p>
                        {!estaLogueado && (
                          <Lock className="w-3.5 h-3.5 text-light-on-surface-variant" />
                        )}
                      </div>
                      <p className="font-body text-[12px] text-light-on-surface-variant">
                        Comunicados comunitarios, cambios de programación y novedades.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={notifNovedades}
                    disabled={guardandoPref}
                    onClick={() =>
                      handleTogglePref('notif_novedades', !notifNovedades)
                    }
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 cursor-pointer ${
                      notifNovedades ? 'bg-light-primary' : 'bg-light-outline-variant'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        notifNovedades ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {!estaLogueado && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAbrirLogin();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer"
                >
                  <span>Iniciar sesión para activar todas las alertas</span>
                </button>
              )}
            </div>
          )}

          {/* TAB 3: SALUDOS Y PERIFONEOS CON YAPE */}
          {tab === 'saludos' && (
            <div className="flex flex-col gap-4">
              <div className="p-5 rounded-md bg-gradient-to-br from-[#742284] to-[#521363] text-white flex flex-col gap-3">
                <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-white/15 font-mono text-[11px] uppercase">
                  <Gift className="w-3.5 h-3.5" />
                  <span>Yape · Saludos al aire</span>
                </span>
                <h3 className="font-headline text-headline-md">
                  ¿Cumpleaños, saludo o perifoneo especial?
                </h3>
                <p className="font-body text-body-md text-white/85">
                  Escanea nuestro QR de Yape, toma foto a tu comprobante desde
                  la app y envíalo directo al WhatsApp de cabina para leerlo en
                  vivo.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onAbrirSaludoYape();
                  }}
                  className="mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-[#00D1B2] hover:bg-[#00b89c] text-[#1a0921] font-label text-label-lg transition-colors cursor-pointer"
                >
                  <Gift className="w-4 h-4" />
                  <span>Enviar saludo con Yape</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer del drawer */}
        <div className="p-4 border-t border-light-outline-variant bg-light-surface flex flex-col gap-2">
          {esAdmin && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onIrAdmin();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Abrir Cabina Admin</span>
            </button>
          )}

          {estaLogueado ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onCerrarSesion();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 font-label text-label-sm transition-opacity cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar sesión</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAbrirLogin();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer"
            >
              <span>Iniciar sesión o crear cuenta</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
