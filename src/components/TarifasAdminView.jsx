import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  cargarTarifasAdmin,
  eliminarTarifaAdmin,
  formatearResumenTarifa,
  guardarTarifaAdmin,
  obtenerInfoTipoTarifa,
  TIPOS_TARIFA,
} from '../lib/tarifas';

const FORM_TARIFA_INICIAL = {
  tipo: 'anuncio',
  nombre: '',
  descripcion: '',
  precio: '',
  dias: '7',
  veces_al_dia: '4',
  destacado: false,
  activo: true,
  orden: '0',
};

export default function TarifasAdminView() {
  const [tarifas, setTarifas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorTabla, setErrorTabla] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');

  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_TARIFA_INICIAL);
  const [guardando, setGuardando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const cargarLista = useCallback(async () => {
    setCargando(true);
    setErrorTabla('');
    const { tarifas: data, error } = await cargarTarifasAdmin();
    if (error) {
      setErrorTabla(
        'Aún no existe la tabla "tarifas" en Supabase. Ejecuta el SQL de migración.'
      );
      setCargando(false);
      return;
    }
    setTarifas(data);
    setCargando(false);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      cargarLista();
    }, 0);
    return () => window.clearTimeout(id);
  }, [cargarLista]);

  const abrirNuevo = () => {
    setEditandoId(null);
    setForm(FORM_TARIFA_INICIAL);
    setMostrarForm(true);
    setFeedback(null);
  };

  const abrirEditar = (t) => {
    setEditandoId(t.id);
    setForm({
      tipo: t.tipo || 'anuncio',
      nombre: t.nombre || '',
      descripcion: t.descripcion || '',
      precio: String(t.precio ?? ''),
      dias: String(t.dias ?? 1),
      veces_al_dia: String(t.veces_al_dia ?? 1),
      destacado: Boolean(t.destacado),
      activo: t.activo !== false,
      orden: String(t.orden ?? 0),
    });
    setMostrarForm(true);
    setFeedback(null);
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setFeedback(null);
    try {
      await guardarTarifaAdmin(form, editandoId);
      setFeedback({
        tipo: 'ok',
        texto: editandoId
          ? 'Tarifa actualizada correctamente.'
          : 'Nueva tarifa agregada al tarifario.',
      });
      setMostrarForm(false);
      setEditandoId(null);
      setForm(FORM_TARIFA_INICIAL);
      await cargarLista();
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto: err?.message || 'No se pudo guardar la tarifa.',
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleToggleActivo = async (t) => {
    try {
      await guardarTarifaAdmin({ ...t, activo: !t.activo }, t.id);
      await cargarLista();
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto: err?.message || 'Error al cambiar estado.',
      });
    }
  };

  const handleEliminar = async (t) => {
    if (!window.confirm(`¿Eliminar la tarifa "${t.nombre}"?`)) return;
    try {
      await eliminarTarifaAdmin(t.id);
      await cargarLista();
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto: err?.message || 'No se pudo eliminar.',
      });
    }
  };

  const tarifasFiltradas =
    filtroTipo === 'todos'
      ? tarifas
      : tarifas.filter((t) => t.tipo === filtroTipo);

  return (
    <div className="flex flex-col gap-5">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'todos', label: `Todas (${tarifas.length})` },
            { id: 'saludo', label: 'Saludos' },
            { id: 'anuncio', label: 'Anuncios' },
            { id: 'perifoneo', label: 'Perifoneos' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltroTipo(f.id)}
              className={`px-3.5 py-1.5 rounded-full font-label text-xs transition-colors cursor-pointer ${
                filtroTipo === f.id
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cargarLista}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-xs hover:bg-light-surface-container cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            onClick={abrirNuevo}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-xs cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Nueva Tarifa</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 p-3.5 rounded-sm text-body-md ${
            feedback.tipo === 'ok'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-light-error-container text-light-on-error-container'
          }`}
        >
          {feedback.tipo === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.texto}</span>
        </div>
      )}

      {/* Formulario crear / editar */}
      {mostrarForm && (
        <form
          onSubmit={handleGuardar}
          className="rounded-md bg-light-surface-container-lowest border-2 border-light-primary/30 p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-title-md text-light-on-surface">
              {editandoId ? 'Editar tarifa' : 'Crear nueva tarifa'}
            </h3>
            <button
              type="button"
              onClick={() => setMostrarForm(false)}
              className="p-1.5 rounded-full hover:bg-light-surface-container cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm text-light-on-surface">
                Tipo de servicio *
              </label>
              <select
                value={form.tipo}
                onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
              >
                {TIPOS_TARIFA.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="font-label text-label-sm text-light-on-surface">
                Nombre del plan o tarifa *
              </label>
              <input
                type="text"
                required
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                placeholder="Ej. Plan Semanal Comercial / Saludo Cumpleaños"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm text-light-on-surface">
                Precio (S/) *
              </label>
              <input
                type="number"
                step="0.50"
                min="0"
                required
                value={form.precio}
                onChange={(e) => setForm({ ...form, precio: e.target.value })}
                placeholder="Ej. 30.00"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm text-light-on-surface">
                ¿Para cuántos días? *
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.dias}
                onChange={(e) => setForm({ ...form, dias: e.target.value })}
                placeholder="Ej. 7"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="font-label text-label-sm text-light-on-surface">
                ¿Cuántas veces al día? *
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.veces_al_dia}
                onChange={(e) =>
                  setForm({ ...form, veces_al_dia: e.target.value })
                }
                placeholder="Ej. 4"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
              <label className="font-label text-label-sm text-light-on-surface">
                Descripción breve (qué incluye)
              </label>
              <input
                type="text"
                value={form.descripcion}
                onChange={(e) =>
                  setForm({ ...form, descripcion: e.target.value })
                }
                placeholder="Ej. Incluye banner en la web, botón de WhatsApp y cuña radial grabada"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 text-body-md outline-none focus:border-light-primary"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 font-label text-label-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.destacado}
                  onChange={(e) =>
                    setForm({ ...form, destacado: e.target.checked })
                  }
                  className="w-4 h-4 accent-light-primary"
                />
                <span>Marcar como Recomendado</span>
              </label>

              <label className="inline-flex items-center gap-2 font-label text-label-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={(e) =>
                    setForm({ ...form, activo: e.target.checked })
                  }
                  className="w-4 h-4 accent-light-primary"
                />
                <span>Visible al público</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMostrarForm(false)}
                className="px-4 py-2 rounded-full bg-light-surface-container text-light-on-surface font-label text-xs cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardando}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-xs cursor-pointer disabled:opacity-60"
              >
                {guardando ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>{editandoId ? 'Guardar cambios' : 'Crear tarifa'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Tabla de tarifas */}
      <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
        {errorTabla ? (
          <div className="p-5 text-body-md text-light-on-surface-variant">
            {errorTabla}
          </div>
        ) : cargando ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-light-primary" />
          </div>
        ) : tarifasFiltradas.length === 0 ? (
          <div className="py-10 text-center text-light-on-surface-variant flex flex-col items-center gap-2">
            <Tag className="w-7 h-7 opacity-40" />
            <p className="font-body text-body-md">
              No hay tarifas en esta categoría. Pulsa «Nueva Tarifa» para crear una.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-light-surface border-b border-light-outline-variant text-[11px] font-mono uppercase text-light-on-surface-variant">
                  <th className="py-3 px-4">Servicio / Plan</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4">Duración y Frecuencia</th>
                  <th className="py-3 px-4">Precio</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/70 text-body-md">
                {tarifasFiltradas.map((t) => {
                  const infoTipo = obtenerInfoTipoTarifa(t.tipo);
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-light-surface/60 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-label font-semibold text-light-on-surface">
                            {t.nombre}
                          </span>
                          {t.destacado && (
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                          )}
                        </div>
                        {t.descripcion && (
                          <p className="text-[12px] text-light-on-surface-variant line-clamp-1">
                            {t.descripcion}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-label text-[11px] ${infoTipo.badgeClass}`}
                        >
                          {infoTipo.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-xs text-light-on-surface">
                        {formatearResumenTarifa(t)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-sm font-bold text-light-primary">
                        S/ {Number(t.precio || 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleToggleActivo(t)}
                          className={`px-2.5 py-0.5 rounded-full font-label text-[11px] cursor-pointer ${
                            t.activo
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-light-surface-container text-light-on-surface-variant'
                          }`}
                        >
                          {t.activo ? 'Activo' : 'Oculto'}
                        </button>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirEditar(t)}
                            className="p-1.5 rounded-full bg-light-surface-variant text-light-primary hover:opacity-90 cursor-pointer"
                            aria-label="Editar tarifa"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminar(t)}
                            className="p-1.5 rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 cursor-pointer"
                            aria-label="Eliminar tarifa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
