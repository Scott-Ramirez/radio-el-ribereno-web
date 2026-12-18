import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { iniciarSesionConGoogle, supabase } from '../lib/supabase';

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

let gisScriptPromise = null;

function cargarGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No browser'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  if (gisScriptPromise) return gisScriptPromise;

  gisScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('GIS error')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('No se pudo cargar Google Sign-In'));
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

async function generarParNonce() {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
    ''
  );
  const encoded = new TextEncoder().encode(rawNonce);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
  const hashedNonce = Array.from(new Uint8Array(hashBuffer), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  return { rawNonce, hashedNonce };
}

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

/**
 * Botón oficial de Google Sign-In:
 * - Si `VITE_GOOGLE_CLIENT_ID` está configurado, usa Google Identity Services + `signInWithIdToken`
 *   (muestra "Radioparlantes el Ribereño" en lugar del subdominio `supabase.co`).
 * - Si no está configurado o falla la carga del script, usa automáticamente el flujo OAuth clásico.
 */
export default function GoogleSignInButton({
  volverAAdmin = false,
  disabled = false,
  onSuccess,
  onError,
}) {
  const tieneClientId =
    Boolean(GOOGLE_CLIENT_ID) && !GOOGLE_CLIENT_ID.includes('PEGA_AQUI');

  const btnContainerRef = useRef(null);
  const [usarFallbackOAuth, setUsarFallbackOAuth] = useState(!tieneClientId);
  const [procesando, setProcesando] = useState(false);

  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  useEffect(() => {
    if (!tieneClientId || usarFallbackOAuth) return undefined;
    let cancelado = false;

    const inicializarGis = async () => {
      try {
        const [{ rawNonce, hashedNonce }] = await Promise.all([
          generarParNonce(),
          cargarGoogleIdentityScript(),
        ]);

        if (cancelado || !window.google?.accounts?.id || !btnContainerRef.current) {
          return;
        }

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: hashedNonce,
          callback: async (response) => {
            if (!response?.credential) {
              onErrorRef.current?.('No se recibió la credencial de Google.');
              return;
            }
            setProcesando(true);
            try {
              const { data, error } = await supabase.auth.signInWithIdToken({
                provider: 'google',
                token: response.credential,
                nonce: rawNonce,
              });
              if (error) {
                throw error;
              }
              onSuccessRef.current?.(data);
            } catch (err) {
              onErrorRef.current?.(
                err?.message || 'No se pudo completar el inicio de sesión con Google.'
              );
            } finally {
              setProcesando(false);
            }
          },
        });

        btnContainerRef.current.innerHTML = '';
        const width = Math.min(
          380,
          Math.max(260, btnContainerRef.current.offsetWidth || 320)
        );
        window.google.accounts.id.renderButton(btnContainerRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          locale: 'es',
          width,
        });
      } catch {
        if (!cancelado) {
          setUsarFallbackOAuth(true);
        }
      }
    };

    inicializarGis();

    return () => {
      cancelado = true;
    };
  }, [tieneClientId, usarFallbackOAuth]);

  const handleOAuthFallback = async () => {
    setProcesando(true);
    try {
      await iniciarSesionConGoogle({ volverAAdmin });
    } catch (err) {
      onErrorRef.current?.(
        err?.message ||
          'No se pudo iniciar sesión con Google. Verifica la configuración.'
      );
      setProcesando(false);
    }
  };

  if (usarFallbackOAuth) {
    return (
      <button
        type="button"
        onClick={handleOAuthFallback}
        disabled={disabled || procesando}
        className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 rounded-full bg-light-surface-container-lowest hover:bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors cursor-pointer disabled:opacity-60 shadow-2xs"
      >
        {procesando ? (
          <Loader2 className="w-5 h-5 animate-spin text-light-primary" />
        ) : (
          <GoogleLogoSvg />
        )}
        <span>Continuar con Google</span>
      </button>
    );
  }

  return (
    <div className="w-full flex flex-col items-center justify-center min-h-[44px]">
      {procesando ? (
        <div className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-sm">
          <Loader2 className="w-4 h-4 animate-spin text-light-primary" />
          <span>Verificando cuenta de Google...</span>
        </div>
      ) : (
        <div
          ref={btnContainerRef}
          className="w-full flex justify-center overflow-hidden"
        />
      )}
    </div>
  );
}
