import { useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function CabinaLoginView({ onLoginSuccess, onVolver }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setCargando(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw new Error(
          'Correo o contraseña incorrectos. Verifica tus credenciales de administrador.'
        );
      }

      setPassword('');
      onLoginSuccess?.();
    } catch (err) {
      setErrorMsg(
        err?.message || 'No se pudo iniciar sesión en este momento.'
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-dvh w-full bg-gradient-to-b from-[#002B8F] via-[#0037B0] to-[#002375] text-white flex flex-col justify-center items-center px-4 py-8 safe-top safe-bottom">
      <div className="w-full max-w-md flex flex-col gap-5">
        <button
          type="button"
          onClick={onVolver}
          className="self-start inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-label text-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver</span>
        </button>

        <section
          aria-labelledby="cabina-login-title"
          className="w-full rounded-2xl bg-white text-[#191C1E] border border-white/60 shadow-2xl p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex flex-col items-center text-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Radioparlantes el Ribereño"
              className="w-16 h-16 rounded-full object-contain bg-[#0037B0] p-1.5 shadow-sm"
            />
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E0E1F4] text-[#0037B0] font-mono text-[11px] font-bold uppercase">
                <Lock className="w-3 h-3" />
                <span>Acceso Restringido</span>
              </span>
              <h1
                id="cabina-login-title"
                className="font-headline text-headline-md text-[#191C1E] mt-2"
              >
                Cabina de Administración
              </h1>
              <p className="font-body text-body-md text-[#434655] mt-0.5">
                Ingresa con tu correo y contraseña de administrador.
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-sm bg-[#FFDAD6] text-[#93000A] text-body-md">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cabina-email"
                className="font-label text-label-sm text-[#191C1E]"
              >
                Correo electrónico
              </label>
              <input
                id="cabina-email"
                type="email"
                required
                autoComplete="email"
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@correo.com"
                className="w-full rounded-sm border border-[#C4C5D7] bg-[#F7F9FB] text-[#191C1E] px-3.5 py-2.5 text-base sm:text-body-md outline-none focus:border-[#0037B0] focus:ring-1 focus:ring-[#0037B0]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="cabina-password"
                className="font-label text-label-sm text-[#191C1E]"
              >
                Contraseña
              </label>
              <input
                id="cabina-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-sm border border-[#C4C5D7] bg-[#F7F9FB] text-[#191C1E] px-3.5 py-2.5 text-base sm:text-body-md outline-none focus:border-[#0037B0] focus:ring-1 focus:ring-[#0037B0]"
              />
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-[#0037B0] hover:bg-[#1D4ED8] text-white font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
            >
              {cargando ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>{cargando ? 'Ingresando...' : 'Ingresar a Cabina'}</span>
            </button>
          </form>
        </section>

        <p className="text-center font-mono text-[11px] text-white/65">
          Radioparlantes el Ribereño · Panel Privado
        </p>
      </div>
    </div>
  );
}
