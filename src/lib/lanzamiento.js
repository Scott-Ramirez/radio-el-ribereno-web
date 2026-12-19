import { supabase } from './supabase';

const CONFIG_LANZAMIENTO_PATH = 'config/lanzamiento.json';

export const LANZAMIENTO_DEFAULT = {
  bloqueado: false,
  titulo: 'Próximo Lanzamiento Oficial',
  subtitulo:
    'Estamos ultimando detalles de nuestra plataforma digital, radio en vivo y cartelera de anuncios locales.',
  fechaTexto: 'Muy pronto estaremos al aire',
  nota: 'Radioparlantes el Ribereño · Señal Digital y Perifoneo Local',
};

export async function cargarConfigLanzamiento() {
  try {
    const { data } = supabase.storage
      .from('media-anuncios')
      .getPublicUrl(CONFIG_LANZAMIENTO_PATH);

    const res = await fetch(`${data.publicUrl}?t=${Date.now()}`, {
      cache: 'no-store',
    });

    if (!res.ok) return LANZAMIENTO_DEFAULT;
    const json = await res.json();
    if (!json || typeof json !== 'object') return LANZAMIENTO_DEFAULT;

    return {
      ...LANZAMIENTO_DEFAULT,
      ...json,
      bloqueado: Boolean(json.bloqueado),
    };
  } catch {
    return LANZAMIENTO_DEFAULT;
  }
}

export async function guardarConfigLanzamiento(config) {
  const payload = {
    ...LANZAMIENTO_DEFAULT,
    ...config,
    bloqueado: Boolean(config.bloqueado),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });

  const { error } = await supabase.storage
    .from('media-anuncios')
    .upload(CONFIG_LANZAMIENTO_PATH, blob, {
      upsert: true,
      cacheControl: '0',
      contentType: 'application/json',
    });

  if (error) {
    throw new Error(
      `No se pudo actualizar el estado de lanzamiento: ${error.message}`
    );
  }

  return payload;
}
