export function construirEnlaceWhatsApp(telefonoRaw, anuncio) {
  if (!telefonoRaw) return null;
  const soloDigitos = String(telefonoRaw).replace(/\D/g, '');
  if (!soloDigitos) return null;

  const telefonoConPais =
    soloDigitos.length === 9 && soloDigitos.startsWith('9')
      ? `51${soloDigitos}`
      : soloDigitos;

  const saludo = `Hola${
    anuncio.nombre_anunciante ? ` ${anuncio.nombre_anunciante}` : ''
  }, vi su anuncio "${anuncio.titulo}" en Radioparlantes el Ribereño y quisiera más información.`;

  return `https://wa.me/${telefonoConPais}?text=${encodeURIComponent(saludo)}`;
}

/**
 * Formatea cuánto tiempo de vigencia le queda a un anuncio (soporta horas y días).
 * Recibe `ahoraMs` como argumento para mantener los componentes puros en React 19.
 */
export function formatearEstadoVigencia(fechaFinIso, ahoraMs) {
  if (!fechaFinIso) {
    return { texto: 'Permanente', urgente: false, porHoras: false };
  }

  const finMs = new Date(fechaFinIso).getTime();
  if (Number.isNaN(finMs)) {
    return { texto: 'Vigente', urgente: false, porHoras: false };
  }

  const diffMs = finMs - ahoraMs;
  if (diffMs <= 0) {
    return { texto: 'Finalizado', urgente: false, porHoras: false };
  }

  const totalMin = Math.ceil(diffMs / 60000);
  const horas = Math.floor(totalMin / 60);
  const minutos = totalMin % 60;

  const fechaFin = new Date(finMs);
  const horaFormateada = fechaFin.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Menos de 24 horas: mostramos cuenta regresiva en horas/minutos (ideal para ofertas del día)
  if (horas < 24) {
    const restante =
      horas === 0
        ? `${minutos} min`
        : minutos > 0
          ? `${horas}h ${minutos}m`
          : `${horas}h`;

    return {
      texto: `Quedan ${restante} · hasta ${horaFormateada}`,
      corto: `Quedan ${restante}`,
      urgente: horas < 6,
      porHoras: true,
    };
  }

  const dias = Math.floor(horas / 24);
  const fechaCorta = fechaFin.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
  });

  return {
    texto: `Hasta ${fechaCorta} (${dias}d)`,
    corto: `Hasta ${fechaCorta}`,
    urgente: false,
    porHoras: false,
  };
}

export function formatearFechaEdicion(timestampMs) {
  const fecha = new Date(timestampMs);
  return fecha.toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatearHoraPublicacion(isoDate) {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
