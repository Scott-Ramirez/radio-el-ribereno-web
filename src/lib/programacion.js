import { supabase } from './supabase';

const CONFIG_BUCKET = 'media-anuncios';
const CONFIG_PATH = 'config/programacion.json';

export const DIAS_SEMANA = [
  { id: 1, corto: 'Lun', letra: 'L', nombre: 'Lunes' },
  { id: 2, corto: 'Mar', letra: 'M', nombre: 'Martes' },
  { id: 3, corto: 'Mié', letra: 'X', nombre: 'Miércoles' },
  { id: 4, corto: 'Jue', letra: 'J', nombre: 'Jueves' },
  { id: 5, corto: 'Vie', letra: 'V', nombre: 'Viernes' },
  { id: 6, corto: 'Sáb', letra: 'S', nombre: 'Sábado' },
  { id: 0, corto: 'Dom', letra: 'D', nombre: 'Domingo' },
];

export const TODOS_LOS_DIAS = [1, 2, 3, 4, 5, 6, 0];

export const ATAJOS_DIAS = [
  { label: 'Todos los días', dias: [1, 2, 3, 4, 5, 6, 0] },
  { label: 'Lun a Vie', dias: [1, 2, 3, 4, 5] },
  { label: 'Lun a Sáb', dias: [1, 2, 3, 4, 5, 6] },
  { label: 'Fin de semana', dias: [6, 0] },
];

export const PROGRAMACION_DEFAULT = [
  {
    id: 'prog-manana',
    titulo: 'Amanecer Ribereño',
    locutor: 'Cabina Central',
    dias: TODOS_LOS_DIAS,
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
    dias: TODOS_LOS_DIAS,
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
    dias: TODOS_LOS_DIAS,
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
    dias: TODOS_LOS_DIAS,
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

export function normalizarDiasBloque(dias) {
  if (!Array.isArray(dias) || dias.length === 0) {
    return TODOS_LOS_DIAS;
  }
  const set = new Set(
    dias.map((d) => Number(d)).filter((d) => d >= 0 && d <= 6)
  );
  if (set.size === 0) return TODOS_LOS_DIAS;
  return TODOS_LOS_DIAS.filter((id) => set.has(id));
}

export function formatearDiasBloque(dias) {
  const ordenados = normalizarDiasBloque(dias);
  if (ordenados.length === 7) return 'Todos los días';

  const infoPorId = new Map(DIAS_SEMANA.map((d) => [d.id, d]));

  if (ordenados.length === 1) {
    return infoPorId.get(ordenados[0])?.nombre || 'Día específico';
  }

  if (ordenados.length === 2) {
    const a = infoPorId.get(ordenados[0])?.corto;
    const b = infoPorId.get(ordenados[1])?.corto;
    return `${a} y ${b}`;
  }

  // Verificar si forman un rango consecutivo en el orden Lun..Dom
  const indices = ordenados.map((id) => TODOS_LOS_DIAS.indexOf(id));
  let esRangoContinuo = true;
  for (let i = 1; i < indices.length; i += 1) {
    if (indices[i] !== indices[i - 1] + 1) {
      esRangoContinuo = false;
      break;
    }
  }

  if (esRangoContinuo) {
    const inicio = infoPorId.get(ordenados[0])?.corto;
    const fin = infoPorId.get(ordenados[ordenados.length - 1])?.corto;
    return `${inicio} a ${fin}`;
  }

  return ordenados.map((id) => infoPorId.get(id)?.corto).join(', ');
}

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

  const fecha = new Date(fechaReferenciaMs);
  const diaActual = fecha.getDay();
  const diasBloque = normalizarDiasBloque(bloque.dias);
  if (!diasBloque.includes(diaActual)) {
    return false;
  }

  const ini = convertirHoraAMinutos(bloque.hora_inicio);
  const fin = convertirHoraAMinutos(bloque.hora_fin);
  if (ini === null || fin === null) return false;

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
 * 2) El bloque cuyo día y rango `hora_inicio` - `hora_fin` coincidan con hoy/ahora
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
      diasTexto: formatearDiasBloque(forzado.dias),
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
      diasTexto: formatearDiasBloque(porHora.dias),
      subtitulo: porHora.descripcion,
      locutor: porHora.locutor,
      enHorario: true,
    };
  }

  const primero = lista[0];
  return {
    titulo: primero.titulo,
    horario: obtenerTextoHorarioBloque(primero),
    diasTexto: formatearDiasBloque(primero.dias),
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
      return json.bloques.map((b) => ({
        ...b,
        dias: normalizarDiasBloque(b.dias),
      }));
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
  const normalizados = bloques.map((b) => ({
    ...b,
    dias: normalizarDiasBloque(b.dias),
  }));

  const payload = JSON.stringify(
    {
      updatedAt: new Date().toISOString(),
      bloques: normalizados,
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

  return normalizados;
}
