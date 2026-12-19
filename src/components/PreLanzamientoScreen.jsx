import { CalendarClock, Lock, Radio } from 'lucide-react';

export default function PreLanzamientoScreen({ config, onIrACabina }) {
  const titulo = config?.titulo || 'Próximo Lanzamiento Oficial';
  const subtitulo =
    config?.subtitulo ||
    'La aplicación aún no está disponible al público hasta su lanzamiento oficial.';
  const fechaTexto = config?.fechaTexto || 'Muy pronto estaremos al aire';
  const nota =
    config?.nota ||
    'Radioparlantes el Ribereño · Señal Digital y Perifoneo Local';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="prelaunch-title"
      className="fixed inset-0 z-[100] min-h-dvh w-full bg-gradient-to-b from-[#002B8F] via-[#0037B0] to-[#002375] text-white flex flex-col justify-between overflow-y-auto px-5 py-8 safe-top safe-bottom"
    >
      {/* Cabecera discreta */}
      <div className="max-w-3xl w-full mx-auto flex items-center justify-center">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 border border-white/20 font-mono text-[11px] sm:text-xs tracking-wider uppercase text-white/95">
          <span className="w-2 h-2 rounded-full bg-[#FF4D4F] animate-pulse" />
          <span>PRÓXIMAMENTE EN LÍNEA</span>
        </span>
      </div>

      {/* Tarjeta central (sin botón de cerrar) */}
      <div className="max-w-xl w-full mx-auto my-auto py-4 flex flex-col items-center text-center gap-5">
        <div className="w-full max-w-[210px] sm:max-w-[250px] rounded-2xl bg-white p-4 shadow-2xl border-2 border-white/80">
          <img
            src="/pwa-512x512.png"
            alt="Radioparlantes el Ribereño"
            className="w-full h-auto object-contain"
          />
        </div>

        <div className="flex flex-col items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C62828] text-white font-label text-xs font-semibold shadow-sm">
            <Radio className="w-3.5 h-3.5" />
            <span>APLICACIÓN NO DISPONIBLE AÚN</span>
          </span>

          <h1
            id="prelaunch-title"
            className="font-display text-3xl sm:text-4xl font-bold text-white text-balance leading-tight"
          >
            {titulo}
          </h1>

          <p className="font-body text-base sm:text-lg text-white/85 max-w-md text-pretty leading-relaxed">
            {subtitulo}
          </p>
        </div>

        <div className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-white/12 border border-white/25 backdrop-blur-xs">
          <CalendarClock className="w-5 h-5 text-white shrink-0" />
          <span className="font-mono text-sm font-semibold text-white">
            {fechaTexto}
          </span>
        </div>
      </div>

      {/* Pie de página + Acceso discreto para el Administrador */}
      <footer className="max-w-3xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/15 text-center sm:text-left">
        <p className="font-mono text-[11px] text-white/70">{nota}</p>

        <button
          type="button"
          onClick={onIrACabina}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/8 hover:bg-white/15 border border-white/15 text-white/75 hover:text-white font-label text-[11px] transition-colors cursor-pointer"
          title="Acceso exclusivo para administrador de cabina"
        >
          <Lock className="w-3 h-3" />
          <span>Acceso Cabina</span>
        </button>
      </footer>
    </div>
  );
}
