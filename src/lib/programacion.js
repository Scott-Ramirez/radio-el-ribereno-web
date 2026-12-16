import { supabase } from './supabase';

const CONFIG_BUCKET = 'media-anuncios';
const CONFIG_PATH = 'config/programacion.json';

export const PROGRAMACION_DEFAULT = [
  {
    id: 'prog-manana',
    titulo: 'Amanecer Ribereño',
    locutor: 'Cabina Central',
    modo_horario: 'rango', // 'rango' | 'frecuencia'
    hora_inicio: '06:00',
    hora_fin: '12:00',
    texto_frecuencia: '',
    etiqueta: 'Matutino',
    descripcion:
      'Noticias locales, comunicados tempranos del puerto y música alegre para empezar el día.',
    destacado_aire: false,
  },
  {
    id: 'prog-tarde',
    titulo: 'Tarde Ribereña',
    locutor: 'En Directo',
    modo_horario: 'rango',
    hora_inicio: '14:00',
    hora_fin: '17:00',
    texto_frecuencia: '',
    etiqueta: 'Música y Saludos',
    descripcion:
      'Música variada, cumbias amazónicas y saludos en vivo para toda la comunidad.',
    destacado_aire: false,
  },
  {
    id: 'prog-perifoneo',
    titulo: 'Avisos del Puerto',
    locutor: 'Locución Local',
    modo_horario: 'frecuencia',
    hora_inicio: '08:00',
    hora_fin: '18:00',
    texto_frecuencia: 'CADA 30 MIN',
    etiqueta: 'Perifoneo',
    descripcion:
      'Lectura de comunicados vecinales, salidas de embarcaciones y ofertas comerciales del día.',
    destacado_aire: false,
  },
  {
    id: 'prog-noche',
    titulo: 'Atardecer en el Puerto',
    locutor: 'Cabina Central',
    modo_horario: 'rango',
    hora_inicio: '17:00',
    hora_fin: '20:00',
    texto_frecuencia: '',
    etiqueta: 'Vespertino',
    descripcion:
      'Boleros, baladas del recuerdo, avisos de última hora y resumen informativo local.',
    destacado_aire: false,
  },
];

function convertirHoraAMinutos(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map((n) => Number.parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function formatearHora12(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return hhmm || '';
  const [h, m] = hhmm.split(':').map((n) => Number.parseInt(n, 10));
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const sufijo = h >= 12 ? 'p. m.' : 'a. m.';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${sufijo}`;
}

export function obtenerTextoHorarioBloque(bloque) {
  if (!bloque) return '';
  if (bloque.modo_horario === 'frecuencia' && bloque.texto_frecuencia) {
    return bloque.texto_frecuencia;
  }
  if (bloque.hora_inicio && bloque.hora_fin) {
    return `${formatearHora12(bloque.hora_inicio)} – ${formatearHora12(
      bloque.hora_fin
    )}`;
  }
  return bloque.texto_frecuencia || 'Horario habitual';
}

export function estaBloqueEnEmision(bloque, fechaReferenciaMs) {
  if (!bloque) return false;
  if (bloque.destacado_aire) return true;
  if (bloque.modo_horario !== 'rango') return false;

  const ini = convertirHoraAMinutos(bloque.hora_inicio);
  const fin = convertirHoraAMinutos(bloque.hora_fin);
  if (ini === null || fin === null) return false;

  const fecha = new Date(fechaReferenciaMs);
  const actualMin = fecha.getHours() * 60 + fecha.getMinutes();

  if (ini <= fin) {
    return actualMin >= ini && actualMin < fin;
  }
  // Soporta horarios que cruzan medianoche (ej. 22:00 a 02:00)
  return actualMin >= ini || actualMin < fin;
}

/**
 * Determina el programa activo actual según:
 * 1) Si el admin marcó manualmente un bloque como `destacado_aire`
 * 2) El bloque cuyo rango `hora_inicio` - `hora_fin` coincida con la hora actual
 * 3) El primer bloque de la lista como respaldo
 */
export function resolverProgramaActual(listaProgramacion, fechaReferenciaMs) {
  const lista =
    Array.isArray(listaProgramacion) && listaProgramacion.length > 0
      ? listaProgramacion
      : PROGRAMACION_DEFAULT;

  const forzado = lista.find((b) => b.destacado_aire);
  if (forzado) {
    return {
      titulo: forzado.titulo,
      horario: obtenerTextoHorarioBloque(forzado),
      subtitulo: forzado.descripcion,
      locutor: forzado.locutor,
      enHorario: true,
    };
  }

  const porHora = lista.find((b) =>
    estaBloqueEnEmision(b, fechaReferenciaMs)
  );
  if (porHora) {
    return {
      titulo: porHora.titulo,
      horario: obtenerTextoHorarioBloque(porHora),
      subtitulo: porHora.descripcion,
      locutor: porHora.locutor,
      enHorario: true,
    };
  }

  const primero = lista[0];
  return {
    titulo: primero.titulo,
    horario: obtenerTextoHorarioBloque(primero),
    subtitulo: primero.descripcion,
    locutor: primero.locutor,
    enHorario: false,
  };
}

/**
 * Carga la programación guardada en Supabase Storage (`media-anuncios/config/programacion.json`).
 * Si aún no se ha personalizado, retorna `PROGRAMACION_DEFAULT`.
 */
export async function cargarProgramacionRadio() {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!supabaseUrl) return PROGRAMACION_DEFAULT;

  try {
    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${CONFIG_BUCKET}/${CONFIG_PATH}?t=${Date.now()}`;
    const res = await fetch(publicUrl, { cache: 'no-store' });
    if (!res.ok) {
      return PROGRAMACION_DEFAULT;
    }
    const json = await res.json();
    if (Array.isArray(json?.bloques) && json.bloques.length > 0) {
      return json.bloques;
    }
    return PROGRAMACION_DEFAULT;
  } catch {
    return PROGRAMACION_DEFAULT;
  }
}

/**
 * Guarda la programación actualizada en Supabase Storage para todos los oyentes.
 */
export async function guardarProgramacionRadio(bloques) {
  const payload = JSON.stringify(
    {
      updatedAt: new Date().toISOString(),
      bloques,
    },
    null,
    2
  );

  const blob = new Blob([payload], { type: 'application/json' });

  const { error } = await supabase.storage
    .from(CONFIG_BUCKET)
    .upload(CONFIG_PATH, blob, {
      cacheControl: '0',
      contentType: 'application/json',
      upsert: true,
    });

  if (error) {
    throw new Error(
      `No se pudo guardar la programación en Supabase: ${error.message}`
    );
  }

  return bloques;
}
