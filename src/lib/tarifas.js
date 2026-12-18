import { supabase } from './supabase';

export const TIPOS_TARIFA = [
  { id: 'saludo', label: 'Saludo / Cumpleaños', badgeClass: 'bg-[#742284]/10 text-[#742284]' },
  { id: 'anuncio', label: 'Anuncio Web + Radio', badgeClass: 'bg-light-surface-variant text-light-primary' },
  { id: 'perifoneo', label: 'Perifoneo Local', badgeClass: 'bg-light-secondary-container text-light-on-secondary-container' },
];

export function obtenerInfoTipoTarifa(tipo) {
  return (
    TIPOS_TARIFA.find((t) => t.id === tipo) || {
      id: tipo,
      label: tipo,
      badgeClass: 'bg-light-surface-container text-light-on-surface',
    }
  );
}

export function formatearResumenTarifa(t) {
  const diasTxt = t.dias === 1 ? '1 día' : `${t.dias} días`;
  const vecesTxt =
    t.veces_al_dia === 1 ? '1 vez al día' : `${t.veces_al_dia} veces al día`;
  return `${diasTxt} · ${vecesTxt}`;
}

export async function cargarTarifasPublicas(tipos = null) {
  try {
    let query = supabase
      .from('tarifas')
      .select('*')
      .eq('activo', true)
      .order('orden', { ascending: true })
      .order('precio', { ascending: true });

    if (Array.isArray(tipos) && tipos.length > 0) {
      query = query.in('tipo', tipos);
    }

    const { data, error } = await query;
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

export async function cargarTarifasAdmin() {
  const { data, error } = await supabase
    .from('tarifas')
    .select('*')
    .order('orden', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) {
    return { tarifas: [], error: error.message };
  }
  return { tarifas: data || [], error: '' };
}

export async function guardarTarifaAdmin(tarifa, idExistente = null) {
  const payload = {
    tipo: tarifa.tipo || 'anuncio',
    nombre: String(tarifa.nombre || '').trim(),
    descripcion: String(tarifa.descripcion || '').trim() || null,
    precio: Math.max(0, Number.parseFloat(tarifa.precio) || 0),
    dias: Math.max(1, Number.parseInt(tarifa.dias, 10) || 1),
    veces_al_dia: Math.max(1, Number.parseInt(tarifa.veces_al_dia, 10) || 1),
    destacado: Boolean(tarifa.destacado),
    activo: tarifa.activo !== false,
    orden: Number.parseInt(tarifa.orden, 10) || 0,
  };

  if (!payload.nombre) {
    throw new Error('El nombre de la tarifa es obligatorio.');
  }

  if (idExistente) {
    const { data, error } = await supabase
      .from('tarifas')
      .update(payload)
      .eq('id', idExistente)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await supabase
    .from('tarifas')
    .insert([payload])
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function eliminarTarifaAdmin(id) {
  const { error } = await supabase.from('tarifas').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
