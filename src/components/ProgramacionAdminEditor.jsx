import { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Radio,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import {
  ATAJOS_DIAS,
  DIAS_SEMANA,
  formatearDiasBloque,
  guardarProgramacionRadio,
  normalizarDiasBloque,
  obtenerTextoHorarioBloque,
  PROGRAMACION_DEFAULT,
  TODOS_LOS_DIAS,
} from '../lib/programacion';

function crearBloqueVacio() {
  return {
    id: `prog-${Date.now()}`,
    titulo: '',
    locutor: 'Cabina Central',
    dias: [...TODOS_LOS_DIAS],
    modo_horario: 'rango',
    hora_inicio: '08:00',
    hora_fin: '12:00',
    texto_frecuencia: '',
    etiqueta: 'En Vivo',
    descripcion: '',
    destacado_aire: false,
  };
}

export default function ProgramacionAdminEditor({
  programacionInicial,
  onProgramacionUpdated,
}) {
  const [bloques, setBloques] = useState(() =>
    Array.isArray(programacionInicial) && programacionInicial.length > 0
      ? programacionInicial.map((b) => ({
          ...b,
          dias: normalizarDiasBloque(b.dias),
        }))
      : PROGRAMACION_DEFAULT
  );

  // Estado del modal de creación / edición
  const [modalOpen, setModalOpen] = useState(false);
  const [esNuevo, setEsNuevo] = useState(false);
  const [draft, setDraft] = useState(null);
  const [rangoDesde, setRangoDesde] = useState(1);
  const [rangoHasta, setRangoHasta] = useState(5);

  const [guardando, setGuardando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const persistirBloques = async (nuevaLista, mensajeOk) => {
    setFeedback(null);
    setGuardando(true);
    try {
      const guardados = await guardarProgramacionRadio(nuevaLista);
      setBloques(guardados);
      onProgramacionUpdated?.(guardados);
      setFeedback({
        tipo: 'ok',
        texto: mensajeOk || 'Programación actualizada correctamente.',
      });
      return true;
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto:
          err?.message ||
          'No se pudo guardar la programación. Intenta nuevamente.',
      });
      return false;
    } finally {
      setGuardando(false);
    }
  };

  const abrirModalNuevo = () => {
    setEsNuevo(true);
    setDraft(crearBloqueVacio());
    setRangoDesde(1);
    setRangoHasta(5);
    setModalOpen(true);
  };

  const abrirModalEditar = (bloque) => {
    const diasNorm = normalizarDiasBloque(bloque.dias);
    setEsNuevo(false);
    setDraft({
      ...bloque,
      dias: [...diasNorm],
    });
    setRangoDesde(diasNorm[0] ?? 1);
    setRangoHasta(diasNorm[diasNorm.length - 1] ?? 0);
    setModalOpen(true);
  };

  const cerrarModal = () => {
    if (guardando) return;
    setModalOpen(false);
    setDraft(null);
  };

  const toggleDiaDraft = (diaId) => {
    if (!draft) return;
    const actuales = normalizarDiasBloque(draft.dias);
    const yaEsta = actuales.includes(diaId);
    if (yaEsta && actuales.length === 1) {
      // Mantener al menos 1 día seleccionado
      return;
    }
    const siguientes = yaEsta
      ? actuales.filter((d) => d !== diaId)
      : [...actuales, diaId];
    setDraft({ ...draft, dias: normalizarDiasBloque(siguientes) });
  };

  const aplicarRangoDias = (desdeId, hastaId) => {
    setRangoDesde(desdeId);
    setRangoHasta(hastaId);
    const iStart = TODOS_LOS_DIAS.indexOf(desdeId);
    const iEnd = TODOS_LOS_DIAS.indexOf(hastaId);
    if (iStart === -1 || iEnd === -1) return;

    const seleccionados =
      iStart <= iEnd
        ? TODOS_LOS_DIAS.slice(iStart, iEnd + 1)
        : [...TODOS_LOS_DIAS.slice(iStart), ...TODOS_LOS_DIAS.slice(0, iEnd + 1)];

    setDraft((prev) =>
      prev ? { ...prev, dias: normalizarDiasBloque(seleccionados) } : prev
    );
  };

  const handleGuardarModal = async (e) => {
    e.preventDefault();
    if (!draft || !draft.titulo.trim()) return;

    const limpio = {
      ...draft,
      titulo: draft.titulo.trim(),
      locutor: (draft.locutor || '').trim(),
      etiqueta: (draft.etiqueta || '').trim(),
      descripcion: (draft.descripcion || '').trim(),
      texto_frecuencia: (draft.texto_frecuencia || '').trim(),
      dias: normalizarDiasBloque(draft.dias),
    };

    const nuevaLista = esNuevo
      ? [...bloques, limpio]
      : bloques.map((item) => (item.id === limpio.id ? limpio : item));

    const ok = await persistirBloques(
      nuevaLista,
      esNuevo
        ? `Programa "${limpio.titulo}" agregado y guardado.`
        : `Cambios en "${limpio.titulo}" guardados.`
    );
    if (ok) {
      setModalOpen(false);
      setDraft(null);
    }
  };

  const handleFijarAlAire = async (id) => {
    const nuevaLista = bloques.map((item) => ({
      ...item,
      destacado_aire: item.id === id ? !item.destacado_aire : false,
    }));
    await persistirBloques(
      nuevaLista,
      'Estado "Al aire" actualizado para todos los oyentes.'
    );
  };

  const handleEliminar = async (bloque) => {
    if (bloques.length <= 1) {
      window.alert('Debe existir al menos un bloque de programación.');
      return;
    }
    if (!window.confirm(`¿Eliminar el programa "${bloque.titulo}"?`)) return;
    const nuevaLista = bloques.filter((item) => item.id !== bloque.id);
    await persistirBloques(
      nuevaLista,
      `Programa "${bloque.titulo}" eliminado.`
    );
  };

  const handleMover = async (index, direccion) => {
    const destino = index + direccion;
    if (destino < 0 || destino >= bloques.length) return;
    const copia = [...bloques];
    const [extraido] = copia.splice(index, 1);
    copia.splice(destino, 0, extraido);
    await persistirBloques(copia, 'Orden de programación actualizado.');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Cabecera compacta */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-light-surface-variant text-light-primary">
            <Clock className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-headline text-headline-md text-light-on-surface">
              Horarios y Programación ({bloques.length})
            </h3>
            <p className="font-body text-xs sm:text-body-md text-light-on-surface-variant">
              Define días y horas de cada programa. Pulsa <strong>Editar</strong>{' '}
              para modificar cualquier bloque sin saturar la pantalla.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={abrirModalNuevo}
          disabled={guardando}
          className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-4 py-2.5 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 shadow-2xs cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nuevo programa
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-md border px-4 py-3 font-body text-body-md ${
            feedback.tipo === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-light-error/30 bg-light-error-container text-light-on-error-container'
          }`}
        >
          {feedback.tipo === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.texto}</span>
        </div>
      )}

      {/* Lista compacta de programas */}
      <div className="overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest divide-y divide-light-outline-variant/70">
        {bloques.map((bloque, idx) => (
          <div
            key={bloque.id}
            className={`flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center transition-colors ${
              bloque.destacado_aire
                ? 'bg-light-secondary-container/25'
                : 'hover:bg-light-surface/70'
            }`}
          >
            {/* Info compacta a la izquierda */}
            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-primary/10 font-mono text-xs font-bold text-light-primary mt-0.5 sm:mt-0">
                {idx + 1}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-title text-base font-bold text-light-on-surface truncate">
                    {bloque.titulo}
                  </p>

                  {bloque.destacado_aire && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-live-signal px-2 py-0.5 font-label text-[10px] uppercase text-white">
                      <Radio className="h-3 w-3" />
                      Fijado al aire
                    </span>
                  )}

                  {bloque.etiqueta && (
                    <span className="rounded-full bg-light-surface-container px-2 py-0.5 font-label text-[11px] text-light-on-surface-variant">
                      {bloque.etiqueta}
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-light-on-surface-variant">
                  <span className="inline-flex items-center gap-1 font-medium text-light-primary">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatearDiasBloque(bloque.dias)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-light-on-surface">
                    <Clock className="h-3.5 w-3.5 text-light-secondary" />
                    {obtenerTextoHorarioBloque(bloque)}
                  </span>
                  {bloque.locutor && (
                    <span className="truncate">· {bloque.locutor}</span>
                  )}
                </div>
              </div>
            </div>

            {/* Acciones compactas a la derecha */}
            <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
              <button
                type="button"
                onClick={() => abrirModalEditar(bloque)}
                disabled={guardando}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-variant px-3.5 py-1.5 font-label text-xs text-light-primary hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Editar
              </button>

              <button
                type="button"
                onClick={() => handleFijarAlAire(bloque.id)}
                disabled={guardando}
                title={
                  bloque.destacado_aire
                    ? 'Quitar fijación manual'
                    : 'Fijar al aire ahora'
                }
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors disabled:opacity-50 cursor-pointer ${
                  bloque.destacado_aire
                    ? 'border-live-signal bg-live-signal text-white'
                    : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:text-light-primary'
                }`}
              >
                <Radio className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleMover(idx, -1)}
                disabled={idx === 0 || guardando}
                aria-label="Subir"
                title="Subir"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-light-outline-variant bg-white text-light-on-surface disabled:opacity-35 cursor-pointer"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleMover(idx, 1)}
                disabled={idx === bloques.length - 1 || guardando}
                aria-label="Bajar"
                title="Bajar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-light-outline-variant bg-white text-light-on-surface disabled:opacity-35 cursor-pointer"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleEliminar(bloque)}
                disabled={guardando}
                aria-label="Eliminar"
                title="Eliminar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal Compacto de Edición / Creación de Programa */}
      {modalOpen && draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={cerrarModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-light-outline-variant bg-light-surface-container-lowest px-5 py-4">
              <div>
                <h4 className="font-headline text-headline-md text-light-on-surface">
                  {esNuevo ? 'Nuevo Programa / Horario' : 'Editar Programa'}
                </h4>
                <p className="font-body text-xs text-light-on-surface-variant">
                  Se guarda automáticamente en la nube al confirmar.
                </p>
              </div>
              <button
                type="button"
                onClick={cerrarModal}
                aria-label="Cerrar"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarModal} className="p-5 flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Nombre del programa *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.titulo}
                    onChange={(e) =>
                      setDraft({ ...draft, titulo: e.target.value })
                    }
                    placeholder="Ej. La Hora Criolla"
                    className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Locutor / Cabina
                  </label>
                  <input
                    type="text"
                    value={draft.locutor || ''}
                    onChange={(e) =>
                      setDraft({ ...draft, locutor: e.target.value })
                    }
                    placeholder="Ej. Cabina Central"
                    className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Etiqueta
                  </label>
                  <input
                    type="text"
                    value={draft.etiqueta || ''}
                    onChange={(e) =>
                      setDraft({ ...draft, etiqueta: e.target.value })
                    }
                    placeholder="Ej. En Vivo / Perifoneo"
                    className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>
              </div>

              {/* Selector de Días: Rango (de día a día) o Días específicos */}
              <div className="rounded-md border border-light-outline-variant bg-light-surface/70 p-3.5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface">
                    <Calendar className="h-4 w-4 text-light-primary" />
                    Días de emisión
                  </label>
                  <span className="rounded-full bg-light-surface-variant px-2.5 py-0.5 font-mono text-[11px] font-bold text-light-primary">
                    {formatearDiasBloque(draft.dias)}
                  </span>
                </div>

                {/* Atajos rápidos */}
                <div className="flex flex-wrap gap-1.5">
                  {ATAJOS_DIAS.map((atajo) => {
                    const activo =
                      normalizarDiasBloque(draft.dias).join(',') ===
                      normalizarDiasBloque(atajo.dias).join(',');
                    return (
                      <button
                        key={atajo.label}
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, dias: [...atajo.dias] })
                        }
                        className={`rounded-full px-2.5 py-1 font-label text-[11px] transition-colors cursor-pointer ${
                          activo
                            ? 'bg-light-primary text-white'
                            : 'border border-light-outline-variant bg-white text-light-on-surface-variant hover:bg-light-surface-container'
                        }`}
                      >
                        {atajo.label}
                      </button>
                    );
                  })}
                </div>

                {/* Selector "De día a día" */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      Desde el día
                    </span>
                    <select
                      value={rangoDesde}
                      onChange={(e) =>
                        aplicarRangoDias(Number(e.target.value), rangoHasta)
                      }
                      className="rounded-sm border border-light-outline-variant bg-white px-2.5 py-1.5 font-body text-base sm:text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
                    >
                      {DIAS_SEMANA.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      Hasta el día
                    </span>
                    <select
                      value={rangoHasta}
                      onChange={(e) =>
                        aplicarRangoDias(rangoDesde, Number(e.target.value))
                      }
                      className="rounded-sm border border-light-outline-variant bg-white px-2.5 py-1.5 font-body text-base sm:text-xs text-light-on-surface focus:border-light-primary focus:outline-none"
                    >
                      {DIAS_SEMANA.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Días individuales clicables */}
                <div>
                  <span className="block mb-1.5 font-mono text-[11px] text-light-on-surface-variant">
                    O marca días específicos:
                  </span>
                  <div className="grid grid-cols-7 gap-1.5">
                    {DIAS_SEMANA.map((dia) => {
                      const marcado = normalizarDiasBloque(draft.dias).includes(
                        dia.id
                      );
                      return (
                        <button
                          key={dia.id}
                          type="button"
                          onClick={() => toggleDiaDraft(dia.id)}
                          title={dia.nombre}
                          className={`rounded-md py-2 text-center font-label text-xs transition-all cursor-pointer ${
                            marcado
                              ? 'bg-light-primary text-white shadow-2xs'
                              : 'border border-light-outline-variant bg-white text-light-on-surface-variant hover:bg-light-surface-container'
                          }`}
                        >
                          {dia.corto}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Horario: Rango de horas o Frecuencia */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Tipo de horario
                  </label>
                  <select
                    value={draft.modo_horario || 'rango'}
                    onChange={(e) =>
                      setDraft({ ...draft, modo_horario: e.target.value })
                    }
                    className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  >
                    <option value="rango">Hora inicio y fin</option>
                    <option value="frecuencia">Frecuencia (Cada X min)</option>
                  </select>
                </div>

                {draft.modo_horario === 'frecuencia' ? (
                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label className="font-label text-label-sm text-light-on-surface">
                      Texto de frecuencia *
                    </label>
                    <input
                      type="text"
                      required
                      value={draft.texto_frecuencia || ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          texto_frecuencia: e.target.value,
                        })
                      }
                      placeholder="Ej. CADA 30 MIN"
                      className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col gap-1">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Hora inicio
                      </label>
                      <input
                        type="time"
                        required
                        value={draft.hora_inicio || '08:00'}
                        onChange={(e) =>
                          setDraft({ ...draft, hora_inicio: e.target.value })
                        }
                        className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Hora fin
                      </label>
                      <input
                        type="time"
                        required
                        value={draft.hora_fin || '12:00'}
                        onChange={(e) =>
                          setDraft({ ...draft, hora_fin: e.target.value })
                        }
                        className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-label-sm text-light-on-surface">
                  Descripción breve
                </label>
                <textarea
                  rows={2}
                  value={draft.descripcion || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, descripcion: e.target.value })
                  }
                  placeholder="Música, saludos o avisos de este bloque..."
                  className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-light-outline-variant pt-4">
                <button
                  type="button"
                  onClick={cerrarModal}
                  disabled={guardando}
                  className="rounded-full bg-light-surface-container-low px-5 py-2.5 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="inline-flex items-center gap-2 rounded-full bg-light-primary px-6 py-2.5 font-label text-label-sm text-white hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
                >
                  {guardando ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {esNuevo ? 'Crear y Guardar' : 'Guardar cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
