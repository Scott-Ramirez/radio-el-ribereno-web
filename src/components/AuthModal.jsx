import { useState } from 'react';
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Loader2,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import { iniciarSesionConGoogle, supabase } from '../lib/supabase';

function GoogleLogoSvg() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29a11.99 11.99 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function AuthModal({ open, onClose }) {
  const [modo, setModo] = useState('login'); // 'login' | 'registro'
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [googleCargando, setGoogleCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [okMsg, setOkMsg] = useState('');

  if (!open) return null;

  const limpiarMensajes = () => {
    setErrorMsg('');
    setOkMsg('');
  };

  const handleGoogle = async () => {
    limpiarMensajes();
    setGoogleCargando(true);
    try {
      await iniciarSesionConGoogle({ volverAAdmin: false });
    } catch (err) {
      setErrorMsg(
        err?.message ||
          'No se pudo iniciar sesión con Google. Verifica la configuración.'
      );
      setGoogleCargando(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    limpiarMensajes();
    setCargando(true);

    try {
      if (modo === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          throw new Error(
            error.message === 'Invalid login credentials'
              ? 'Correo o contraseña incorrectos.'
              : error.message
          );
        }
        onClose();
      } else {
        if (password.length < 6) {
          throw new Error('La contraseña debe tener al menos 6 caracteres.');
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: nombre.trim() || email.trim().split('@')[0],
            },
          },
        });

        if (error) {
          throw new Error(error.message);
        }

        if (data?.session) {
          onClose();
        } else {
          setOkMsg(
            '¡Cuenta creada! Revisa tu correo para confirmar tu cuenta y luego inicia sesión.'
          );
          setModo('login');
          setPassword('');
        }
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Ocurrió un error al autenticar.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 sm:p-7 flex flex-col gap-5 shadow-2xl my-auto"
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="El Ribereño"
              className="w-11 h-11 rounded-full object-contain bg-light-primary/10 p-1 shrink-0"
            />
            <div>
              <h2
                id="auth-modal-title"
                className="font-headline text-headline-md text-light-on-surface"
              >
                {modo === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta gratis'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Radioparlantes el Ribereño
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="p-2 rounded-full text-light-on-surface-variant hover:bg-light-surface-container transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Beneficios breves */}
        <div className="grid grid-cols-3 gap-2 p-3 rounded-md bg-light-surface border border-light-outline-variant/80 text-center">
          <div className="flex flex-col items-center gap-1">
            <Palette className="w-4 h-4 text-light-primary" />
            <span className="font-label text-[11px] text-light-on-surface-variant leading-tight">
              Colores de la app
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <BellRing className="w-4 h-4 text-live-signal" />
            <span className="font-label text-[11px] text-light-on-surface-variant leading-tight">
              Alertas totales
            </span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span className="font-label text-[11px] text-light-on-surface-variant leading-tight">
              Saludos al aire
            </span>
          </div>
        </div>

        {/* Botón Google */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={googleCargando || cargando}
          className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 rounded-full bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60"
        >
          {googleCargando ? (
            <Loader2 className="w-5 h-5 animate-spin text-light-primary" />
          ) : (
            <GoogleLogoSvg />
          )}
          <span>Continuar con Google</span>
        </button>

        {/* Separador */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-light-outline-variant" />
          <span className="font-mono text-[11px] text-light-on-surface-variant uppercase">
            o con tu correo
          </span>
          <div className="h-px flex-1 bg-light-outline-variant" />
        </div>

        {/* Selector Iniciar sesión / Crear cuenta */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-light-surface-container-low border border-light-outline-variant/70">
          <button
            type="button"
            onClick={() => {
              setModo('login');
              limpiarMensajes();
            }}
            className={`py-2 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
              modo === 'login'
                ? 'bg-light-primary text-light-on-primary shadow-2xs'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            onClick={() => {
              setModo('registro');
              limpiarMensajes();
            }}
            className={`py-2 rounded-full font-label text-label-sm transition-colors cursor-pointer ${
              modo === 'registro'
                ? 'bg-light-primary text-light-on-primary shadow-2xs'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Crear cuenta
          </button>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3 rounded-sm bg-light-error-container text-light-on-error-container text-body-md">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {okMsg && (
          <div className="flex items-start gap-2.5 p-3 rounded-sm bg-emerald-50 border border-emerald-200 text-emerald-800 text-body-md">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{okMsg}</span>
          </div>
        )}

        {/* Formulario Email / Password */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {modo === 'registro' && (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="auth-nombre"
                className="font-label text-label-sm text-light-on-surface"
              >
                Tu nombre
              </label>
              <input
                id="auth-nombre"
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. María López"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3.5 py-2.5 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
              />
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="auth-email"
              className="font-label text-label-sm text-light-on-surface"
            >
              Correo electrónico
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tucorreo@ejemplo.com"
              className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3.5 py-2.5 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="auth-password"
              className="font-label text-label-sm text-light-on-surface"
            >
              Contraseña
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={
                modo === 'login' ? 'current-password' : 'new-password'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-3.5 py-2.5 text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={cargando || googleCargando}
            className="mt-1 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {cargando && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {modo === 'login' ? 'Ingresar a mi cuenta' : 'Registrarme gratis'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
