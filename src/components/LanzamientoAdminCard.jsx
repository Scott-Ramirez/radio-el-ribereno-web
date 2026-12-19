import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Rocket,
  Save,
  Unlock,
} from 'lucide-react';
import { guardarConfigLanzamiento } from '../lib/lanzamiento';

export default function LanzamientoAdminCard({
  config,
  onConfigUpdated,
}) {
  const [form, setForm] = useState(config);
  const [guardando, setGuardando] = useState(false);
  const [editandoTexto, setEditandoTexto] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const estaBloqueado = Boolean(config?.bloqueado);

  const toggleBloqueo = async () => {
    setGuardando(true);
    setFeedback(null);
    try {
      const nuevo = await guardarConfigLanzamiento({
        ...config,
        ...form,
        bloqueado: !estaBloqueado,
      });
      setForm(nuevo);
      onConfigUpdated?.(nuevo);
      setFeedback({
        tipo: 'ok',
        texto: nuevo.bloqueado
          ? 'Modo Pre-Lanzamiento ACTIVADO. El público verá la pantalla de espera y no podrá cerrarla.'
          : '¡Lanzamiento Oficial ACTIVADO! La web y app ya están abiertas para todo el público.',
      });
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto: err?.message || 'No se pudo cambiar el estado.',
      });
    } finally {
      setGuardando(false);
    }
  };

  const handleGuardarTextos = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setFeedback(null);
    try {
      const nuevo = await guardarConfigLanzamiento({
        ...config,
        ...form,
        bloqueado: estaBloqueado,
      });
      setForm(nuevo);
      onConfigUpdated?.(nuevo);
      setEditandoTexto(false);
      setFeedback({
        tipo: 'ok',
        texto: 'Textos de la pantalla de pre-lanzamiento guardados.',
      });
    } catch (err) {
      setFeedback({
        tipo: 'error',
        texto: err?.message || 'Error al guardar textos.',
      });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section
      className={`rounded-lg border-2 p-5 flex flex-col gap-4 ${
        estaBloqueado
          ? 'border-amber-400 bg-amber-50/70'
          : 'border-light-outline-variant bg-light-surface-container-lowest'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
              estaBloqueado
                ? 'bg-amber-500 text-white'
                : 'bg-emerald-100 text-emerald-700'
            }`}
          >
            {estaBloqueado ? (
              <Lock className="w-5 h-5" />
            ) : (
              <Rocket className="w-5 h-5" />
            )}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-headline text-title-md text-light-on-surface">
                Estado de Lanzamiento Público
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                  estaBloqueado
                    ? 'bg-amber-200 text-amber-950'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {estaBloqueado ? 'BLOQUEADO (PRE-LANZAMIENTO)' : 'PÚBLICO (EN LÍNEA)'}
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant mt-0.5">
              {estaBloqueado
                ? 'Los visitantes ven la pantalla de espera sin botón de cerrar. Tú siempre puedes entrar como Admin y desactivarlo con un clic.'
                : 'La aplicación está abierta para todo el público. Activa el bloqueo si quieres mostrar la pantalla de próximo lanzamiento.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setForm(config);
              setEditandoTexto((v) => !v);
            }}
            className="px-3.5 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest hover:bg-light-surface-container text-light-on-surface font-label text-xs cursor-pointer"
          >
            {editandoTexto ? 'Ocultar textos' : 'Editar mensaje'}
          </button>

          <button
            type="button"
            disabled={guardando}
            onClick={toggleBloqueo}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-label text-label-sm transition-colors cursor-pointer disabled:opacity-60 ${
              estaBloqueado
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-amber-500 hover:bg-amber-600 text-white'
            }`}
          >
            {guardando ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : estaBloqueado ? (
              <Unlock className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            <span>
              {estaBloqueado
                ? 'Desactivar bloqueo (Lanzar ahora)'
                : 'Activar pantalla Pre-Lanzamiento'}
            </span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 p-3 rounded-sm text-body-md ${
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

      {editandoTexto && (
        <form
          onSubmit={handleGuardarTextos}
          className="pt-3 border-t border-light-outline-variant/60 grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface">
              Título principal
            </label>
            <input
              type="text"
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
              className="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md outline-none focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface">
              Texto de fecha / aviso
            </label>
            <input
              type="text"
              value={form.fechaTexto}
              onChange={(e) => setForm({ ...form, fechaTexto: e.target.value })}
              placeholder="Ej. Lanzamiento: Sábado 20 de Diciembre · 8:00 a. m."
              className="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md outline-none focus:border-light-primary"
            />
          </div>

          <div className="sm:col-span-2 flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface">
              Descripción
            </label>
            <textarea
              rows={2}
              value={form.subtitulo}
              onChange={(e) => setForm({ ...form, subtitulo: e.target.value })}
              className="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md outline-none focus:border-light-primary resize-none"
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-xs cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar textos</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
