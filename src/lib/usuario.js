import { supabase } from './supabase';

export const ADMIN_EMAILS = ['anthonyscottramirez@gmail.com'];

export const PREFERENCIAS_DEFAULT = {
  tema_color: 'ribereno',
  notif_en_vivo: true,
  notif_anuncios: true,
  notif_novedades: true,
};

export function esCorreoAdmin(email) {
  if (!email) return false;
  return ADMIN_EMAILS.includes(String(email).trim().toLowerCase());
}

export function esUsuarioAdmin(session, perfil) {
  if (!session?.user) return false;
  if (perfil?.rol === 'admin') return true;
  return esCorreoAdmin(session.user.email);
}

/**
 * Carga o crea el perfil del usuario autenticado en `public.perfiles_usuario`.
 * Si la tabla aún no existe en Supabase, devuelve un perfil local funcional sin romper la app.
 */
export async function cargarOCrearPerfil(user) {
  if (!user) return null;

  const rolDefault = esCorreoAdmin(user.email) ? 'admin' : 'usuario';
  const nombreDefault =
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    (user.email ? user.email.split('@')[0] : 'Oyente');

  const perfilFallback = {
    id: user.id,
    email: user.email || '',
    nombre: nombreDefault,
    rol: rolDefault,
    ...PREFERENCIAS_DEFAULT,
  };

  try {
    const { data, error } = await supabase
      .from('perfiles_usuario')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (error) {
      return perfilFallback;
    }

    if (data) {
      return {
        ...perfilFallback,
        ...data,
        rol: data.rol === 'admin' || rolDefault === 'admin' ? 'admin' : 'usuario',
      };
    }

    const { data: creado, error: insertError } = await supabase
      .from('perfiles_usuario')
      .upsert(perfilFallback, { onConflict: 'id' })
      .select()
      .single();

    if (insertError) {
      return perfilFallback;
    }

    return creado;
  } catch {
    return perfilFallback;
  }
}

/**
 * Actualiza preferencias del perfil (tema_color, notif_en_vivo, notif_anuncios, notif_novedades).
 */
export async function actualizarPerfilUsuario(userId, cambios) {
  if (!userId) return { ok: false };

  const { data, error } = await supabase
    .from('perfiles_usuario')
    .update({
      ...cambios,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select()
    .maybeSingle();

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, data };
}
