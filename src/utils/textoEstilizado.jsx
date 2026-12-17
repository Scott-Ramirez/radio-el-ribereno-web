import { Fragment } from 'react';

/**
 * Parsea formato inline seguro sin usar dangerouslySetInnerHTML:
 *  - **negrita**
 *  - *cursiva*
 *  - __subrayado__
 *  - ==resaltado==
 */
function renderizarInline(texto, keyPrefix) {
  const regex = /(\*\*[^*]+\*\*|__[^_]+__|==[^=]+==|\*[^*]+\*)/g;
  const partes = texto.split(regex);

  return partes.map((parte, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (parte.startsWith('**') && parte.endsWith('**') && parte.length > 4) {
      return (
        <strong key={key} className="font-bold text-light-on-surface">
          {parte.slice(2, -2)}
        </strong>
      );
    }
    if (parte.startsWith('__') && parte.endsWith('__') && parte.length > 4) {
      return (
        <span
          key={key}
          className="underline decoration-light-primary/70 underline-offset-2"
        >
          {parte.slice(2, -2)}
        </span>
      );
    }
    if (parte.startsWith('==') && parte.endsWith('==') && parte.length > 4) {
      return (
        <mark
          key={key}
          className="rounded-xs bg-amber-200/80 px-1 py-0.5 font-semibold text-amber-950"
        >
          {parte.slice(2, -2)}
        </mark>
      );
    }
    if (parte.startsWith('*') && parte.endsWith('*') && parte.length > 2) {
      return (
        <em key={key} className="italic">
          {parte.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={key}>{parte}</Fragment>;
  });
}

/**
 * Renderiza texto enriquecido para anuncios:
 *  - Líneas con `## ` -> Subtítulo interno
 *  - Líneas con `- ` o `• ` -> Lista con viñetas
 *  - Inline: **negrita**, *cursiva*, __subrayado__, ==resaltado==
 */
export default function TextoEstilizado({ texto, className = '' }) {
  if (!texto) return null;

  const lineas = String(texto).split('\n');
  const bloques = [];
  let listaActual = [];

  const vaciarLista = () => {
    if (listaActual.length > 0) {
      bloques.push({ tipo: 'lista', items: listaActual });
      listaActual = [];
    }
  };

  for (const linea of lineas) {
    const trimmed = linea.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      listaActual.push(trimmed.slice(2));
    } else {
      vaciarLista();
      if (trimmed.startsWith('## ')) {
        bloques.push({ tipo: 'subtitulo', contenido: trimmed.slice(3) });
      } else if (trimmed === '') {
        bloques.push({ tipo: 'espacio' });
      } else {
        bloques.push({ tipo: 'parrafo', contenido: linea });
      }
    }
  }
  vaciarLista();

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {bloques.map((bloque, i) => {
        if (bloque.tipo === 'espacio') {
          return <div key={`sp-${i}`} className="h-1" />;
        }
        if (bloque.tipo === 'subtitulo') {
          return (
            <h4
              key={`sub-${i}`}
              className="font-title text-sm font-bold text-light-primary mt-1"
            >
              {renderizarInline(bloque.contenido, `sub-${i}`)}
            </h4>
          );
        }
        if (bloque.tipo === 'lista') {
          return (
            <ul
              key={`ul-${i}`}
              className="flex flex-col gap-1 pl-4 list-disc marker:text-light-primary"
            >
              {bloque.items.map((item, j) => (
                <li key={`li-${i}-${j}`}>
                  {renderizarInline(item, `li-${i}-${j}`)}
                </li>
              ))}
            </ul>
          );
        }
        return (
          <p key={`p-${i}`}>
            {renderizarInline(bloque.contenido, `p-${i}`)}
          </p>
        );
      })}
    </div>
  );
}
