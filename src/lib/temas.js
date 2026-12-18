export const TEMAS_APP = [
  {
    id: 'ribereno',
    nombre: 'Azul Ribereño',
    descripcion: 'Clásico oficial azul real, rojo y blanco',
    muestra: ['#0037B0', '#C62828', '#F7F9FB'],
    esOscuro: false,
  },
  {
    id: 'nocturno',
    nombre: 'Cabina Nocturna',
    descripcion: 'Modo oscuro suave para escuchar de noche',
    muestra: ['#0B1120', '#1E325C', '#E11D48'],
    esOscuro: true,
  },
  {
    id: 'selva',
    nombre: 'Río y Selva',
    descripcion: 'Verde esmeralda amazónico fresco y claro',
    muestra: ['#047857', '#DC2626', '#F4FAF7'],
    esOscuro: false,
  },
  {
    id: 'pasion',
    nombre: 'Rojo Radio',
    descripcion: 'Estilo vibrante de emisora en vivo',
    muestra: ['#B91C1C', '#F59E0B', '#FDF7F7'],
    esOscuro: false,
  },
  {
    id: 'atardecer',
    nombre: 'Atardecer Ribereño',
    descripcion: 'Violeta profundo con acentos coral',
    muestra: ['#5B21B6', '#E11D48', '#F8F6FC'],
    esOscuro: false,
  },
];

const STORAGE_KEY = 'ribereno_tema_color';

export function aplicarTemaEnDocumento(temaId) {
  if (typeof document === 'undefined') return;
  const valido = TEMAS_APP.some((t) => t.id === temaId) ? temaId : 'ribereno';

  if (valido === 'ribereno') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', valido);
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, valido);
  } catch {
    // Ignorar en modo privado estricto
  }
}

export function leerTemaLocal() {
  if (typeof window === 'undefined') return 'ribereno';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return TEMAS_APP.some((t) => t.id === saved) ? saved : 'ribereno';
  } catch {
    return 'ribereno';
  }
}
