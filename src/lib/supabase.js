import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[Radio El Ribereño] Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en las variables de entorno.'
  );
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);

/**
 * Inicia el flujo OAuth con Google mediante Supabase Auth.
 * Si `volverAAdmin` es true, recuerda regresar a la vista `#admin` tras el callback.
 */
export async function iniciarSesionConGoogle({ volverAAdmin = false } = {}) {
  if (typeof window !== 'undefined' && volverAAdmin) {
    window.sessionStorage.setItem('ribereno_post_oauth', 'admin');
  }

  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : undefined;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    throw error;
  }
  return data;
}

/**
 * Convierte la clave pública VAPID en formato URL-safe Base64 a un Uint8Array
 * requerido por PushManager.subscribe().
 */
export function urlBase64ToUint8Array(base64String) {
  const cleanString = base64String.trim();
  const padding = '='.repeat((4 - (cleanString.length % 4)) % 4);
  const base64 = (cleanString + padding).replace(/-/g, '+').replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Verifica si el navegador actual ya tiene una suscripción Web Push activa.
 */
export async function verificarSuscripcionExistente() {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    return { soportado: false, suscrito: false, permiso: 'unsupported' };
  }

  if (Notification.permission !== 'granted') {
    return {
      soportado: true,
      suscrito: false,
      permiso: Notification.permission,
    };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    if (!registration) {
      return { soportado: true, suscrito: false, permiso: 'granted' };
    }
    const sub = await registration.pushManager.getSubscription();
    return {
      soportado: true,
      suscrito: Boolean(sub),
      permiso: Notification.permission,
    };
  } catch {
    return {
      soportado: true,
      suscrito: false,
      permiso: Notification.permission,
    };
  }
}

/**
 * Solicita permiso de notificaciones al usuario, suscribe el Service Worker
 * usando VITE_VAPID_PUBLIC_KEY y registra la suscripción en `suscripciones_push`.
 * Si `userId` está presente, guarda también las preferencias granulares (en vivo, anuncios, novedades).
 * Si es invitado (`!userId`), solo activa alertas "En Vivo".
 */
export async function suscribirNotificacionesPush({
  userId = null,
  preferencias = null,
} = {}) {
  if (
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window) ||
    !('Notification' in window)
  ) {
    throw new Error(
      'Tu navegador no soporta notificaciones Web Push. En iPhone/iPad primero instala la app en Inicio.'
    );
  }

  const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey || vapidPublicKey.includes('PEGA_AQUI')) {
    throw new Error(
      'Falta configurar VITE_VAPID_PUBLIC_KEY en las variables de entorno.'
    );
  }

  const permiso = await Notification.requestPermission();
  if (permiso !== 'granted') {
    throw new Error(
      'Permiso de notificaciones denegado. Habilítalo desde el candado de la barra de direcciones.'
    );
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);
    try {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey,
      });
    } catch (firstErr) {
      // Recuperación automática si quedó un Service Worker / token FCM corrupto tras reinstalar la PWA
      const msg = String(firstErr?.message || '');
      if (
        firstErr?.name === 'AbortError' ||
        msg.toLowerCase().includes('push service')
      ) {
        try {
          const oldSub = await registration.pushManager.getSubscription();
          if (oldSub) {
            await oldSub.unsubscribe();
          }
          await registration.unregister();
          await navigator.serviceWorker.register('/sw.js', { scope: '/' });
          const freshReg = await navigator.serviceWorker.ready;
          subscription = await freshReg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey,
          });
        } catch {
          throw new Error(
            'El servicio Push de Google (FCM) rechazó el registro en este dispositivo. Si usas Brave activa "Google Push" en brave://settings/privacy; en Android prueba activar/desactivar Modo Avión o desactivar DNS privado (AdGuard).'
          );
        }
      } else {
        throw firstErr;
      }
    }
  }

  const subJson = subscription.toJSON();
  const endpoint = subJson.endpoint;
  const p256dh = subJson.keys?.p256dh;
  const auth = subJson.keys?.auth;

  if (!endpoint || !p256dh || !auth) {
    throw new Error('No se pudieron obtener las llaves criptográficas de Push.');
  }

  const payloadBase = { endpoint, p256dh, auth };
  const payloadExtendido = userId
    ? {
        ...payloadBase,
        user_id: userId,
        notif_en_vivo: preferencias?.notif_en_vivo ?? true,
        notif_anuncios: preferencias?.notif_anuncios ?? true,
        notif_novedades: preferencias?.notif_novedades ?? true,
      }
    : {
        ...payloadBase,
        notif_en_vivo: true,
        notif_anuncios: false,
        notif_novedades: false,
      };

  // Upsert compatible con RLS: primero intenta con columnas de preferencias;
  // si la BD aún no tiene las columnas nuevas, hace fallback automático al formato base.
  const { error: upsertError } = await supabase
    .from('suscripciones_push')
    .upsert(payloadExtendido, {
      onConflict: 'endpoint',
      ignoreDuplicates: !userId,
    });

  if (upsertError) {
    const esColumnaInexistente =
      upsertError.code === '42703' ||
      upsertError.code === 'PGRST204' ||
      String(upsertError.message || '').includes('column');

    if (esColumnaInexistente) {
      const { error: fallbackErr } = await supabase
        .from('suscripciones_push')
        .upsert(payloadBase, { onConflict: 'endpoint', ignoreDuplicates: true });

      if (fallbackErr && fallbackErr.code !== '23505') {
        if (fallbackErr.code === '42P10') {
          const { error: insertErr } = await supabase
            .from('suscripciones_push')
            .insert(payloadBase);
          if (insertErr && insertErr.code !== '23505') {
            throw new Error(insertErr.message);
          }
        } else {
          throw new Error(fallbackErr.message);
        }
      }
    } else if (upsertError.code === '42P10') {
      const { error: insertError } = await supabase
        .from('suscripciones_push')
        .insert(payloadBase);

      if (insertError && insertError.code !== '23505') {
        throw new Error(insertError.message);
      }
    } else if (upsertError.code !== '23505') {
      throw new Error(upsertError.message);
    }
  }

  return subscription;
}

/**
 * Actualiza las preferencias de notificación del dispositivo actual si ya tiene suscripción Push.
 */
export async function sincronizarPreferenciasPush(userId, preferencias) {
  if (
    !userId ||
    typeof window === 'undefined' ||
    !('serviceWorker' in navigator) ||
    !('PushManager' in window)
  ) {
    return;
  }

  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub?.endpoint) return;

    await supabase
      .from('suscripciones_push')
      .update({
        user_id: userId,
        notif_en_vivo: Boolean(preferencias.notif_en_vivo),
        notif_anuncios: Boolean(preferencias.notif_anuncios),
        notif_novedades: Boolean(preferencias.notif_novedades),
      })
      .eq('endpoint', sub.endpoint);
  } catch {
    // Silencioso si las columnas nuevas aún no fueron migradas
  }
}
