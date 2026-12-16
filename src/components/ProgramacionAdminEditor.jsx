import { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Loader2,
  Plus,
  Radio,
  Save,
  Trash2,
} from 'lucide-react';
import {
  guardarProgramacionRadio,
  obtenerTextoHorarioBloque,
  PROGRAMACION_DEFAULT,
} from '../lib/programacion';

export default function ProgramacionAdminEditor({
  programacionInicial,
  onProgramacionUpdated,
}) {
  const [bloques, setBloques] = useState(() =>
    Array.isArray(programacionInicial) && programacionInicial.length > 0
      ? programacionInicial
      : PROGRAMACION_DEFAULT
  );
  const [guardando, setGuardando] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const actualizarBloque = (id, cambios) => {
    setBloques((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...cambios } : item))
    );
  };

  const marcarEnAireManual = (id) => {
    setBloques((prev) =>
      prev.map((item) => ({
        ...item,
        destacado_aire: item.id === id ? !item.destacado_aire : false,
      }))
    );
  };

  const agregarBloque = () => {
    const nuevo = {
      id: `prog-${Date.now()}`,
      titulo: 'Nuevo Programa',
      locutor: 'Cabina Central',
      modo_horario: 'rango',
      hora_inicio: '18:00',
      hora_fin: '20:00',
      texto_frecuencia: '',
      etiqueta: 'En Vivo',
      descripcion: 'Descripción de la música, avisos o secuencia del programa.',
      destacado_aire: false,
    };
    setBloques((prev) => [...prev, nuevo]);
  };

  const eliminarBloque = (id) => {
    if (bloques.length <= 1) {
      window.alert('Debe existir al menos un bloque de programación.');
      return;
    }
    setBloques((prev) => prev.filter((item) => item.id !== id));
  };

  const moverBloque = (index, direccion) => {
    const destino = index + direccion;
    if (destino < 0 || destino >= bloques.length) return;
    const copia = [...bloques];
    const [extraido] = copia.splice(index, 1);
    copia.splice(destino, 0, extraido);
    setBloques(copia);
  };

  const handleGuardar = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setGuardando(true);
    try {
      await guardarProgramacionRadio(bloques);
      onProgramacionUpdated?.(bloques);
      setFeedback({
        tipo: 'ok',
        texto:
          '¡Horarios y programación actualizados! Ya son visibles para todos los oyentes.',
      });
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto:
          err?.message ||
          'No se pudo guardar la programación. Intenta nuevamente.',
      });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={handleGuardar} className="flex flex-col gap-6">
      <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-gutter-lg flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-light-surface-variant text-light-primary">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-headline text-headline-md text-light-on-surface">
                Horarios y Programación de la Radio
              </h3>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Configura las horas de inicio y fin de cada programa. El sistema
                mostrará automáticamente cuál está en emisión según la hora del
                día, o puedes fijar uno manualmente al aire.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={agregarBloque}
            className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-variant px-4 py-2 font-label text-label-sm text-light-primary hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Agregar programa
          </button>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-sm border p-3.5 font-body text-body-md ${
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

        <div className="flex flex-col gap-4">
          {bloques.map((bloque, idx) => (
            <div
              key={bloque.id}
              className={`rounded-md border p-4 sm:p-5 flex flex-col gap-4 transition-colors ${
                bloque.destacado_aire
                  ? 'border-2 border-live-signal bg-light-secondary-container/20'
                  : 'border-light-outline-variant bg-light-surface/60'
              }`}
            >
              {/* Barra superior de cada bloque */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant/60 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-light-primary text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">
                    {bloque.titulo || 'Sin título'}
                  </span>
                  <span className="rounded-full bg-light-surface-variant px-2.5 py-0.5 font-mono text-xs text-light-primary">
                    {obtenerTextoHorarioBloque(bloque)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => marcarEnAireManual(bloque.id)}
                    title="Forzar este programa en la portada principal ahora"
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-label text-xs transition-colors cursor-pointer ${
                      bloque.destacado_aire
                        ? 'bg-live-signal text-on-live-signal'
                        : 'border border-light-outline-variant bg-white text-light-on-surface-variant hover:bg-light-surface-container'
                    }`}
                  >
                    <Radio className="h-3.5 w-3.5" />
                    {bloque.destacado_aire ? 'Fijado al aire' : 'Fijar al aire'}
                  </button>

                  <button
                    type="button"
                    onClick={() => moverBloque(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Subir programa"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-light-outline-variant bg-white text-light-on-surface disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => moverBloque(idx, 1)}
                    disabled={idx === bloques.length - 1}
                    aria-label="Bajar programa"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-light-outline-variant bg-white text-light-on-surface disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => eliminarBloque(bloque.id)}
                    aria-label="Eliminar programa"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Campos editables del bloque */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2 flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Nombre del programa o espacio *
                  </label>
                  <input
                    type="text"
                    required
                    value={bloque.titulo}
                    onChange={(e) =>
                      actualizarBloque(bloque.id, { titulo: e.target.value })
                    }
                    placeholder="Ej. Tarde Ribereña"
                    className="w-full rounded-sm border border-light-outline-variant bg-white px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Locutor / Cabina
                  </label>
                  <input
                    type="text"
                    value={bloque.locutor || ''}
                    onChange={(e) =>
                      actualizarBloque(bloque.id, { locutor: e.target.value })
                    }
                    placeholder="Ej. Mateo Ríos"
                    className="w-full rounded-sm border border-light-outline-variant bg-white px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Etiqueta
                  </label>
                  <input
                    type="text"
                    value={bloque.etiqueta || ''}
                    onChange={(e) =>
                      actualizarBloque(bloque.id, { etiqueta: e.target.value })
                    }
                    placeholder="Ej. Perifoneo / En Vivo"
                    className="w-full rounded-sm border border-light-outline-variant bg-white px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  />
                </div>
              </div>

              {/* Configuración de Hora Exacta o Frecuencia */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Tipo de horario
                  </label>
                  <select
                    value={bloque.modo_horario || 'rango'}
                    onChange={(e) =>
                      actualizarBloque(bloque.id, {
                        modo_horario: e.target.value,
                      })
                    }
                    className="w-full rounded-sm border border-light-outline-variant bg-white px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                  >
                    <option value="rango">Hora inicio y fin</option>
                    <option value="frecuencia">Frecuencia (ej. Cada 30 min)</option>
                  </select>
                </div>

                {bloque.modo_horario === 'frecuencia' ? (
                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label className="font-label text-label-sm text-light-on-surface">
                      Texto de frecuencia *
                    </label>
                    <input
                      type="text"
                      required
                      value={bloque.texto_frecuencia || ''}
                      onChange={(e) =>
                        actualizarBloque(bloque.id, {
                          texto_frecuencia: e.target.value,
                        })
                      }
                      placeholder="Ej. CADA 30 MIN · LUNES A DOMINGO"
                      className="w-full rounded-sm border border-light-outline-variant bg-white px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col gap-1">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Hora de inicio
                      </label>
                      <input
                        type="time"
                        required
                        value={bloque.hora_inicio || '08:00'}
                        onChange={(e) =>
                          actualizarBloque(bloque.id, {
                            hora_inicio: e.target.value,
                          })
                        }
                        className="w-full rounded-sm border border-light-outline-variant bg-white px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Hora de fin
                      </label>
                      <input
                        type="time"
                        required
                        value={bloque.hora_fin || '12:00'}
                        onChange={(e) =>
                          actualizarBloque(bloque.id, {
                            hora_fin: e.target.value,
                          })
                        }
                        className="w-full rounded-sm border border-light-outline-variant bg-white px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label className="font-label text-label-sm text-light-on-surface">
                  Descripción breve del programa
                </label>
                <textarea
                  rows={2}
                  value={bloque.descripcion || ''}
                  onChange={(e) =>
                    actualizarBloque(bloque.id, {
                      descripcion: e.target.value,
                    })
                  }
                  placeholder="Describe qué se transmite en este horario..."
                  className="w-full rounded-sm border border-light-outline-variant bg-white px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={agregarBloque}
            className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-white px-4 py-2.5 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Añadir otro bloque
          </button>

          <button
            type="submit"
            disabled={guardando}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary px-7 py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 shadow-sm cursor-pointer"
          >
            {guardando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Guardando horarios...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Guardar Horarios y Programación
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
