import { supabase } from './supabase';

export const CHAT_CONFIG_DEFAULT = {
  id: 1,
  activo: false,
  titulo: 'Chat en Vivo · Cabina',
  mensaje_fijado: '¡Bienvenidos! Deja tu saludo o pedido musical en vivo.',
  solo_logueados: false,
};

export async function cargarConfigChat() {
  try {
    const { data, error } = await supabase
      .from('chat_config')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (error || !data) {
      return { config: CHAT_CONFIG_DEFAULT, tablaDisponible: !error };
    }
    return { config: { ...CHAT_CONFIG_DEFAULT, ...data }, tablaDisponible: true };
  } catch {
    return { config: CHAT_CONFIG_DEFAULT, tablaDisponible: false };
  }
}

export async function actualizarConfigChat(cambios) {
  const payload = {
    id: 1,
    ...cambios,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('chat_config')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function cargarMensajesChat(limite = 80) {
  const { data, error } = await supabase
    .from('chat_mensajes')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limite);

  if (error) {
    return { mensajes: [], error: error.message };
  }
  // Devolver en orden cronológico (antiguos arriba, nuevos abajo estilo YouTube Live)
  return { mensajes: (data || []).reverse(), error: '' };
}

export async function enviarMensajeChat({
  userId = null,
  autorNombre,
  autorAvatar = null,
  esAdmin = false,
  mensaje,
}) {
  const textoLimpio = String(mensaje || '').trim().slice(0, 400);
  const nombreLimpio = String(autorNombre || 'Oyente').trim().slice(0, 40);

  if (!textoLimpio) {
    throw new Error('Escribe un mensaje antes de enviar.');
  }

  const { data, error } = await supabase
    .from('chat_mensajes')
    .insert([
      {
        user_id: userId,
        autor_nombre: nombreLimpio,
        autor_avatar: autorAvatar,
        es_admin: Boolean(esAdmin),
        mensaje: textoLimpio,
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function eliminarMensajeChat(id) {
  const { error } = await supabase.from('chat_mensajes').delete().eq('id', id);
  if (error) {
    throw new Error(error.message);
  }
}

export async function limpiarTodoElChat() {
  const { error } = await supabase
    .from('chat_mensajes')
    .delete()
    .not('id', 'is', null);
  if (error) {
    throw new Error(error.message);
  }
}

export function suscribirChatRealtime({
  canalId = 'chat-vivo-publico',
  onConfigChange,
  onNuevoMensaje,
  onMensajeEliminado,
}) {
  const channel = supabase
    .channel(canalId)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'chat_config' },
      (payload) => {
        if (payload.new && onConfigChange) {
          onConfigChange({ ...CHAT_CONFIG_DEFAULT, ...payload.new });
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'chat_mensajes' },
      (payload) => {
        if (payload.new && onNuevoMensaje) {
          onNuevoMensaje(payload.new);
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'chat_mensajes' },
      (payload) => {
        if (payload.old?.id && onMensajeEliminado) {
          onMensajeEliminado(payload.old.id);
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
