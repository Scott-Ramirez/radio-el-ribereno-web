import { supabase } from './supabase';

const CONFIG_YAPE_PATH = 'config/yape.json';

export const YAPE_CONFIG_DEFAULT = {
  whatsappDueno: '51926832620',
  numeroYape: '926 832 620',
  titularYape: 'Radioparlantes el Ribereño',
  precioSugerido: 'S/ 5.00',
  nota: 'Yapea y envía la foto de tu comprobante para leer tu saludo de cumpleaños, dedicatoria o perifoneo al aire.',
  qrUrl: '',
};

function sanitizarNombreArchivo(nombre) {
  return String(nombre || 'archivo.jpg')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .toLowerCase();
}

export function normalizarWhatsappPeru(numero) {
  const limpio = String(numero || '').replace(/\D/g, '');
  if (!limpio) return '51926832620';
  if (limpio.length === 9 && limpio.startsWith('9')) {
    return `51${limpio}`;
  }
  return limpio;
}

export async function cargarConfigYape() {
  try {
    const { data } = supabase.storage
      .from('media-anuncios')
      .getPublicUrl(CONFIG_YAPE_PATH);

    const res = await fetch(`${data.publicUrl}?t=${Date.now()}`, {
      cache: 'no-store',
    });

    if (!res.ok) return YAPE_CONFIG_DEFAULT;
    const json = await res.json();
    if (!json || typeof json !== 'object') return YAPE_CONFIG_DEFAULT;

    return {
      ...YAPE_CONFIG_DEFAULT,
      ...json,
    };
  } catch {
    return YAPE_CONFIG_DEFAULT;
  }
}

export async function guardarConfigYape(config) {
  const payload = {
    ...YAPE_CONFIG_DEFAULT,
    ...config,
    whatsappDueno: normalizarWhatsappPeru(config.whatsappDueno),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });

  const { error } = await supabase.storage
    .from('media-anuncios')
    .upload(CONFIG_YAPE_PATH, blob, {
      upsert: true,
      cacheControl: '0',
      contentType: 'application/json',
    });

  if (error) {
    throw new Error(`No se pudo guardar la configuración de Yape: ${error.message}`);
  }

  return payload;
}

export async function subirImagenQrYape(file) {
  const cleanName = sanitizarNombreArchivo(file.name);
  const path = `config/yape-qr-${Date.now()}-${cleanName}`;

  const { error } = await supabase.storage
    .from('media-anuncios')
    .upload(path, file, {
      upsert: true,
      cacheControl: '3600',
    });

  if (error) {
    throw new Error(`No se pudo subir la imagen del QR: ${error.message}`);
  }

  const { data } = supabase.storage.from('media-anuncios').getPublicUrl(path);
  return data.publicUrl;
}

export async function subirComprobanteYape(file) {
  const cleanName = sanitizarNombreArchivo(file.name || 'comprobante.jpg');
  const path = `yapes/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${cleanName}`;

  const { error } = await supabase.storage
    .from('media-anuncios')
    .upload(path, file, {
      upsert: false,
      cacheControl: '3600',
    });

  if (error) {
    throw new Error(`No se pudo subir el comprobante: ${error.message}`);
  }

  const { data } = supabase.storage.from('media-anuncios').getPublicUrl(path);
  return data.publicUrl;
}

export async function registrarSaludoYape(datos) {
  try {
    const { data, error } = await supabase
      .from('saludos_yape')
      .insert([datos])
      .select()
      .single();

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Error al registrar saludo' };
  }
}
