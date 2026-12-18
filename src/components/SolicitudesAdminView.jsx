import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  MessageCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';

function construirWhatsappCliente(telefonoRaw, nombreNegocio) {
  if (!telefonoRaw) return null;
  const soloDigitos = String(telefonoRaw).replace(/\D/g, '');
  if (!soloDigitos) return null;
  const conPais =
    soloDigitos.length === 9 && soloDigitos.startsWith('9')
      ? `51${soloDigitos}`
      : soloDigitos;
  const texto = `Hola ${nombreNegocio}, te escribimos de Radioparlantes el Ribereño respecto a tu solicitud para anunciar con nosotros.`;
  return `https://wa.me/${conPais}?text=${encodeURIComponent(texto)}`;
}

export default function SolicitudesAdminView({
  solicitudes,
  cargando,
  procesandoId,
  onRefresh,
  onToggleEstado,
  onEliminar,
}) {
  const [filtro, setFiltro] = useState('pendiente'); // 'pendiente' | 'atendida' | 'todas'

  const pendientes = solicitudes.filter((s) => s.estado !== 'atendida');
  const atendidas = solicitudes.filter((s) => s.estado === 'atendida');

  const lista =
    filtro === 'pendiente'
      ? pendientes
      : filtro === 'atendida'
        ? atendidas
        : solicitudes;

  return (
    <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant px-5 py-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'pendiente', label: `Pendientes (${pendientes.length})` },
            { id: 'atendida', label: `Atendidas (${atendidas.length})` },
            { id: 'todas', label: `Todas (${solicitudes.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFiltro(tab.id)}
              className={`rounded-full px-3 py-1 font-label text-xs transition-colors cursor-pointer ${
                filtro === tab.id
                  ? 'bg-light-primary text-white'
                  : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={cargando}
          className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-xs text-light-on-surface hover:bg-light-surface-container cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${cargando ? 'animate-spin' : ''}`}
          />
          Actualizar
        </button>
      </div>

      {cargando && solicitudes.length === 0 ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-light-primary" />
        </div>
      ) : lista.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-12 px-4 text-center text-light-on-surface-variant">
          <Inbox className="h-9 w-9 opacity-40" />
          <p className="font-body text-body-md">
            No hay solicitudes en esta bandeja por el momento.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-light-outline-variant/70">
          {lista.map((item) => {
            const esAtendida = item.estado === 'atendida';
            const waUrl = construirWhatsappCliente(
              item.telefono,
              item.nombre_negocio
            );
            const ocupado = procesandoId === item.id;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center hover:bg-light-surface/60"
              >
                <div className="min-w-0 flex-1 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label text-[11px] ${
                        esAtendida
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-950 font-bold'
                      }`}
                    >
                      {esAtendida ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <Clock className="h-3 w-3" />
                      )}
                      {esAtendida ? 'Atendida' : 'Pendiente'}
                    </span>

                    <span className="font-mono text-[11px] text-light-on-surface-variant">
                      {item.created_at
                        ? new Date(item.created_at).toLocaleString('es-PE', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : ''}
                    </span>
                  </div>

                  <p className="font-title text-base font-bold text-light-on-surface">
                    {item.nombre_negocio}
                  </p>

                  <p className="font-mono text-xs text-light-primary font-semibold">
                    Tel / WhatsApp: {item.telefono}
                  </p>

                  {item.mensaje && (
                    <p className="mt-1 rounded-sm bg-light-surface border border-light-outline-variant/60 px-3 py-2 font-body text-xs sm:text-body-md text-light-on-surface-variant whitespace-pre-line">
                      {item.mensaje}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 font-label text-xs text-white hover:bg-emerald-700 transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() =>
                      onToggleEstado(
                        item,
                        esAtendida ? 'pendiente' : 'atendida'
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label text-xs transition-colors disabled:opacity-50 cursor-pointer ${
                      esAtendida
                        ? 'border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:bg-light-surface-container'
                        : 'bg-light-surface-variant text-light-primary hover:opacity-90'
                    }`}
                  >
                    {ocupado ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {esAtendida ? 'Reabrir' : 'Marcar atendida'}
                  </button>

                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => onEliminar(item)}
                    aria-label="Eliminar solicitud"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
