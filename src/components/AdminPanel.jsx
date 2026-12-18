import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  DollarSign,
  Gift,
  Image,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  MessageCircle,
  Music,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { iniciarSesionConGoogle, supabase } from '../lib/supabase';
import { CATEGORIAS_ANUNCIO } from '../constants/categorias';
import { formatearEstadoVigencia } from '../utils/tiempoVigencia';
import { resolverProgramaActual } from '../lib/programacion';
import ProgramacionAdminEditor from './ProgramacionAdminEditor';
import CunaAudioPlayer from './CunaAudioPlayer';
import SolicitudesAdminView from './SolicitudesAdminView';
import YapeAdminView from './YapeAdminView';
import ChatAdminView from './ChatAdminView';
import TarifasAdminView from './TarifasAdminView';
import TextoEstilizado from '../utils/textoEstilizado';

const FORM_INICIAL = {
  titulo: '',
  subtitulo: '',
  descripcion: '',
  categoria: 'General',
  whatsapp_contacto: '',
  nombre_anunciante: '',
  direccion: '',
  monto_cobrado: '',
  duracion_valor: '7',
  duracion_unidad: 'dias', // 'horas' | 'dias'
  destacado: false,
};

const ATAJOS_VIGENCIA = [
  { label: '2 horas', valor: '2', unidad: 'horas' },
  { label: '4 horas', valor: '4', unidad: 'horas' },
  { label: '8 horas', valor: '8', unidad: 'horas' },
  { label: '12 horas', valor: '12', unidad: 'horas' },
  { label: '24 horas', valor: '24', unidad: 'horas' },
  { label: '3 días', valor: '3', unidad: 'dias' },
  { label: '7 días', valor: '7', unidad: 'dias' },
  { label: '15 días', valor: '15', unidad: 'dias' },
  { label: '30 días', valor: '30', unidad: 'dias' },
];

const PLANTILLAS_PUSH = [
  {
    label: '🔴 Perifoneo en Vivo',
    tipo: 'en_vivo',
    title: '🔴 ¡Radioparlantes el Ribereño EN VIVO!',
    body: 'Inició el perifoneo en vivo con comunicados importantes de la comunidad. ¡Toca aquí para escuchar ahora!',
  },
  {
    label: '📢 Nuevo Anuncio / Oferta',
    tipo: 'anuncio',
    title: '📢 Nuevo anuncio en Radioparlantes el Ribereño',
    body: 'Acabamos de publicar una nueva oferta comercial en nuestra cartelera. ¡Entra a verla ahora!',
  },
  {
    label: '📰 Comunicado / Novedad',
    tipo: 'novedad',
    title: '📰 Comunicado de la Comunidad — El Ribereño',
    body: 'Atención vecinos: hay una nueva noticia o comunicado importante publicado en la web.',
  },
  {
    label: '🎵 Música y Saludos',
    tipo: 'en_vivo',
    title: '🎵 ¡Estamos al aire con Música y Saludos!',
    body: 'Sintoniza Radioparlantes el Ribereño y disfruta nuestra programación en vivo.',
  },
];

function GoogleLogoSvg() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29a11.99 11.99 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function sanitizarNombreArchivo(nombre) {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .toLowerCase();
}

function extraerRutaBucket(publicUrl) {
  if (!publicUrl) return null;
  const marker = '/storage/v1/object/public/media-anuncios/';
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

async function subirArchivoMedia(file, carpeta) {
  const cleanName = sanitizarNombreArchivo(file.name);
  const uniquePath = `${carpeta}/${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}-${cleanName}`;

  const { error: uploadError } = await supabase.storage
    .from('media-anuncios')
    .upload(uniquePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(
      `Error al subir archivo a ${carpeta}: ${uploadError.message}`
    );
  }

  const { data } = supabase.storage
    .from('media-anuncios')
    .getPublicUrl(uniquePath);

  return data.publicUrl;
}

export default function AdminPanel({
  session,
  esAdmin,
  checkingAuth,
  programacion,
  onProgramacionChanged,
  onVolverPublico,
  onAnunciosChanged,
  chatActivo = false,
  onChatConfigChanged,
}) {
  // Navegación del Sidebar (Dashboard Admin)
  const [seccion, setSeccion] = useState('resumen'); // 'resumen' | 'anuncios' | 'push' | 'programacion'
  const [sidebarAbiertoMovil, setSidebarAbiertoMovil] = useState(false);

  // Estado Login (Google + Email/Password)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Estado Notificación Push En Vivo / Anuncios / Novedades
  const [pushTipo, setPushTipo] = useState('en_vivo');
  const [pushTitle, setPushTitle] = useState(PLANTILLAS_PUSH[0].title);
  const [pushBody, setPushBody] = useState(PLANTILLAS_PUSH[0].body);
  const [pushSending, setPushSending] = useState(false);
  const [pushFeedback, setPushFeedback] = useState(null);

  // Estado Formulario y Listado de Anuncios Admin
  const [mostrarFormAnuncio, setMostrarFormAnuncio] = useState(false);
  const [editandoAnuncio, setEditandoAnuncio] = useState(null);
  const [mantenerVigenciaActual, setMantenerVigenciaActual] = useState(true);
  const [imagenExistenteUrl, setImagenExistenteUrl] = useState(null);
  const [audioExistenteUrl, setAudioExistenteUrl] = useState(null);
  const [filtroEstadoAnuncios, setFiltroEstadoAnuncios] = useState('todos'); // 'todos' | 'vigentes' | 'vencidos'
  const [form, setForm] = useState(FORM_INICIAL);
  const [imagenFile, setImagenFile] = useState(null);
  const [imagenPreviewUrl, setImagenPreviewUrl] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState(null);
  const [previewAudioActivo, setPreviewAudioActivo] = useState(null);
  const [verPreviewTexto, setVerPreviewTexto] = useState(false);
  const imagenInputRef = useRef(null);
  const audioInputRef = useRef(null);
  const descripcionRef = useRef(null);

  const aplicarFormatoTexto = (prefijo, sufijo = '', ejemplo = 'texto') => {
    const el = descripcionRef.current;
    const textoActual = form.descripcion || '';

    if (!el) {
      setForm({
        ...form,
        descripcion: `${textoActual}${prefijo}${ejemplo}${sufijo}`,
      });
      return;
    }

    const start = el.selectionStart ?? textoActual.length;
    const end = el.selectionEnd ?? textoActual.length;
    const seleccionado = textoActual.slice(start, end) || ejemplo;
    const nuevoTexto =
      textoActual.slice(0, start) +
      prefijo +
      seleccionado +
      sufijo +
      textoActual.slice(end);

    setForm({ ...form, descripcion: nuevoTexto });
    window.setTimeout(() => {
      el.focus();
      const posIni = start + prefijo.length;
      el.setSelectionRange(posIni, posIni + seleccionado.length);
    }, 0);
  };

  useEffect(() => {
    return () => {
      if (imagenPreviewUrl) {
        URL.revokeObjectURL(imagenPreviewUrl);
      }
    };
  }, [imagenPreviewUrl]);

  useEffect(() => {
    return () => {
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  const handleSeleccionarImagen = (file) => {
    if (imagenPreviewUrl) {
      URL.revokeObjectURL(imagenPreviewUrl);
    }
    setImagenFile(file || null);
    setImagenPreviewUrl(file ? URL.createObjectURL(file) : null);
    if (!file && imagenInputRef.current) {
      imagenInputRef.current.value = '';
    }
  };

  const handleSeleccionarAudio = (file) => {
    if (audioPreviewUrl) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    setPreviewAudioActivo(null);
    setAudioFile(file || null);
    setAudioPreviewUrl(file ? URL.createObjectURL(file) : null);
    if (!file && audioInputRef.current) {
      audioInputRef.current.value = '';
    }
  };

  const abrirFormNuevoAnuncio = () => {
    setEditandoAnuncio(null);
    setMantenerVigenciaActual(true);
    setImagenExistenteUrl(null);
    setAudioExistenteUrl(null);
    setForm(FORM_INICIAL);
    handleSeleccionarImagen(null);
    handleSeleccionarAudio(null);
    setFormFeedback(null);
    setMostrarFormAnuncio(true);
  };

  const abrirFormEditarAnuncio = (item) => {
    setEditandoAnuncio(item);
    setMantenerVigenciaActual(true);
    setImagenExistenteUrl(item.imagen_url || null);
    setAudioExistenteUrl(item.audio_url || null);
    setForm({
      titulo: item.titulo || '',
      subtitulo: item.subtitulo || '',
      descripcion: item.descripcion || '',
      categoria: item.categoria || 'General',
      whatsapp_contacto: item.whatsapp_contacto || '',
      nombre_anunciante: item.nombre_anunciante || '',
      direccion: item.direccion || '',
      monto_cobrado:
        item.monto_cobrado !== null && item.monto_cobrado !== undefined
          ? String(item.monto_cobrado)
          : '',
      duracion_valor: '7',
      duracion_unidad: 'dias',
      destacado: Boolean(item.destacado),
    });
    handleSeleccionarImagen(null);
    handleSeleccionarAudio(null);
    setFormFeedback(null);
    setMostrarFormAnuncio(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cerrarFormAnuncio = () => {
    setMostrarFormAnuncio(false);
    setEditandoAnuncio(null);
    setImagenExistenteUrl(null);
    setAudioExistenteUrl(null);
    handleSeleccionarImagen(null);
    handleSeleccionarAudio(null);
  };

  const [guardandoAnuncio, setGuardandoAnuncio] = useState(false);
  const [formFeedback, setFormFeedback] = useState(null);

  const [anunciosAdmin, setAnunciosAdmin] = useState([]);
  const [solicitudesAdmin, setSolicitudesAdmin] = useState([]);
  const [cargandoSolicitudes, setCargandoSolicitudes] = useState(false);
  const [procesandoSolicitudId, setProcesandoSolicitudId] = useState(null);
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());
  const [cargandoLista, setCargandoLista] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);

  const cargarSolicitudesAdmin = useCallback(async () => {
    setCargandoSolicitudes(true);
    const { data, error } = await supabase
      .from('solicitudes_anuncio')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      setSolicitudesAdmin(data);
    }
    setCargandoSolicitudes(false);
  }, []);

  const cargarAnunciosAdmin = useCallback(async () => {
    setCargandoLista(true);
    const { data, error } = await supabase
      .from('anuncios')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      setAnunciosAdmin(data);
      setAhoraMs(Date.now());
    }
    setCargandoLista(false);
  }, []);

  useEffect(() => {
    if (!session) return undefined;
    const id = window.setTimeout(() => {
      cargarAnunciosAdmin();
      cargarSolicitudesAdmin();
    }, 0);
    return () => window.clearTimeout(id);
  }, [session, cargarAnunciosAdmin, cargarSolicitudesAdmin]);

  const handleToggleEstadoSolicitud = async (item, nuevoEstado) => {
    setProcesandoSolicitudId(item.id);
    const { error } = await supabase
      .from('solicitudes_anuncio')
      .update({ estado: nuevoEstado })
      .eq('id', item.id);

    if (!error) {
      setSolicitudesAdmin((prev) =>
        prev.map((s) =>
          s.id === item.id ? { ...s, estado: nuevoEstado } : s
        )
      );
    } else {
      window.alert(`No se pudo actualizar el estado: ${error.message}`);
    }
    setProcesandoSolicitudId(null);
  };

  const handleEliminarSolicitud = async (item) => {
    if (
      !window.confirm(
        `¿Eliminar la solicitud de "${item.nombre_negocio}"?`
      )
    ) {
      return;
    }
    setProcesandoSolicitudId(item.id);
    const { error } = await supabase
      .from('solicitudes_anuncio')
      .delete()
      .eq('id', item.id);

    if (!error) {
      setSolicitudesAdmin((prev) => prev.filter((s) => s.id !== item.id));
    } else {
      window.alert(`No se pudo eliminar la solicitud: ${error.message}`);
    }
    setProcesandoSolicitudId(null);
  };

  const handleGoogleLogin = async () => {
    setLoginError('');
    setGoogleLoading(true);
    try {
      await iniciarSesionConGoogle({ volverAAdmin: true });
    } catch (err) {
      setLoginError(
        err?.message ||
          'No se pudo iniciar sesión con Google. Verifica que el proveedor Google esté activo en Supabase Auth.'
      );
      setGoogleLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setLoginError(
        'Credenciales incorrectas o usuario no registrado. Verifica tu correo y contraseña.'
      );
    } else {
      setPassword('');
    }
    setLoginLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const handleEnviarAlertaVivo = async (e) => {
    e.preventDefault();
    setPushFeedback(null);

    if (!pushTitle.trim() || !pushBody.trim()) {
      setPushFeedback({
        tipo: 'error',
        texto: 'Ingresa un título y un mensaje para la alerta Push.',
      });
      return;
    }

    setPushSending(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData?.session?.access_token;

      if (!accessToken) {
        throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
      }

      const { data, error } = await supabase.functions.invoke(
        'notificar-vivo',
        {
          body: {
            title: pushTitle.trim(),
            body: pushBody.trim(),
            tipo: pushTipo,
          },
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (error) {
        throw error;
      }

      const detalleEnvio =
        typeof data?.enviados === 'number'
          ? ` (${data.enviados} dispositivos notificados)`
          : typeof data?.sent === 'number'
            ? ` (${data.sent} dispositivos notificados)`
            : '';

      setPushFeedback({
        tipo: 'ok',
        texto: `¡Alerta Web Push enviada con éxito a los vecinos suscritos!${detalleEnvio}`,
      });
    } catch (err) {
      setPushFeedback({
        tipo: 'error',
        texto:
          err?.message ||
          'No se pudo invocar la función notificar-vivo. Revisa los permisos o logs en Supabase.',
      });
    } finally {
      setPushSending(false);
    }
  };

  const handleCrearAnuncio = async (e) => {
    e.preventDefault();
    setFormFeedback(null);

    if (!form.titulo.trim() || !form.descripcion.trim()) {
      setFormFeedback({
        tipo: 'error',
        texto: 'El título y la descripción del anuncio son obligatorios.',
      });
      return;
    }

    setGuardandoAnuncio(true);
    try {
      let imagen_url = editandoAnuncio ? imagenExistenteUrl : null;
      let audio_url = editandoAnuncio ? audioExistenteUrl : null;
      const rutasAntiguasABorrar = [];

      if (imagenFile) {
        imagen_url = await subirArchivoMedia(imagenFile, 'imagenes');
        if (editandoAnuncio?.imagen_url) {
          const oldImgPath = extraerRutaBucket(editandoAnuncio.imagen_url);
          if (oldImgPath) rutasAntiguasABorrar.push(oldImgPath);
        }
      } else if (editandoAnuncio?.imagen_url && !imagenExistenteUrl) {
        const oldImgPath = extraerRutaBucket(editandoAnuncio.imagen_url);
        if (oldImgPath) rutasAntiguasABorrar.push(oldImgPath);
      }

      if (audioFile) {
        audio_url = await subirArchivoMedia(audioFile, 'audios');
        if (editandoAnuncio?.audio_url) {
          const oldAudioPath = extraerRutaBucket(editandoAnuncio.audio_url);
          if (oldAudioPath) rutasAntiguasABorrar.push(oldAudioPath);
        }
      } else if (editandoAnuncio?.audio_url && !audioExistenteUrl) {
        const oldAudioPath = extraerRutaBucket(editandoAnuncio.audio_url);
        if (oldAudioPath) rutasAntiguasABorrar.push(oldAudioPath);
      }

      const cantidad = Math.max(
        1,
        Number.parseFloat(form.duracion_valor) || 1
      );
      const esPorHoras = form.duracion_unidad === 'horas';
      const msDuracion = esPorHoras
        ? cantidad * 60 * 60 * 1000
        : cantidad * 24 * 60 * 60 * 1000;

      const montoNumerico = Number.parseFloat(form.monto_cobrado) || 0;

      if (editandoAnuncio) {
        const datosActualizados = {
          titulo: form.titulo.trim(),
          subtitulo: form.subtitulo.trim() || null,
          descripcion: form.descripcion.trim(),
          categoria: form.categoria,
          imagen_url,
          audio_url,
          whatsapp_contacto: form.whatsapp_contacto.trim() || null,
          nombre_anunciante: form.nombre_anunciante.trim() || null,
          direccion: form.direccion.trim() || null,
          monto_cobrado: montoNumerico,
          destacado: Boolean(form.destacado),
          activo: true,
        };

        if (!mantenerVigenciaActual) {
          const ahora = new Date();
          datosActualizados.fecha_inicio = ahora.toISOString();
          datosActualizados.fecha_fin = new Date(
            ahora.getTime() + msDuracion
          ).toISOString();
        }

        const { error: updateError } = await supabase
          .from('anuncios')
          .update(datosActualizados)
          .eq('id', editandoAnuncio.id);

        if (updateError) {
          throw updateError;
        }

        if (rutasAntiguasABorrar.length > 0) {
          await supabase.storage
            .from('media-anuncios')
            .remove(rutasAntiguasABorrar);
        }

        setFormFeedback({
          tipo: 'ok',
          texto: `Anuncio "${datosActualizados.titulo}" actualizado correctamente.`,
        });
      } else {
        const fechaInicio = new Date();
        const fechaFin = new Date(fechaInicio.getTime() + msDuracion);

        const nuevoAnuncio = {
          titulo: form.titulo.trim(),
          subtitulo: form.subtitulo.trim() || null,
          descripcion: form.descripcion.trim(),
          categoria: form.categoria,
          imagen_url,
          audio_url,
          whatsapp_contacto: form.whatsapp_contacto.trim() || null,
          nombre_anunciante: form.nombre_anunciante.trim() || null,
          direccion: form.direccion.trim() || null,
          monto_cobrado: montoNumerico,
          destacado: Boolean(form.destacado),
          activo: true,
          fecha_inicio: fechaInicio.toISOString(),
          fecha_fin: fechaFin.toISOString(),
        };

        const { error: insertError } = await supabase
          .from('anuncios')
          .insert(nuevoAnuncio);

        if (insertError) {
          throw insertError;
        }

        setFormFeedback({
          tipo: 'ok',
          texto: `Anuncio publicado correctamente por ${cantidad} ${
            esPorHoras ? 'hora(s)' : 'día(s)'
          }.`,
        });
      }

      setForm(FORM_INICIAL);
      cerrarFormAnuncio();

      await cargarAnunciosAdmin();
      onAnunciosChanged?.();
    } catch (err) {
      setFormFeedback({
        tipo: 'error',
        texto:
          err?.message ||
          'Ocurrió un error al registrar el anuncio en Supabase.',
      });
    } finally {
      setGuardandoAnuncio(false);
    }
  };

  const handleEliminarAnuncio = async (anuncio) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar el anuncio "${anuncio.titulo}"?`
    );
    if (!confirmar) return;

    setEliminandoId(anuncio.id);
    try {
      const { error } = await supabase
        .from('anuncios')
        .delete()
        .eq('id', anuncio.id);

      if (error) {
        throw error;
      }

      const rutasABorrar = [
        extraerRutaBucket(anuncio.imagen_url),
        extraerRutaBucket(anuncio.audio_url),
      ].filter(Boolean);

      if (rutasABorrar.length > 0) {
        await supabase.storage.from('media-anuncios').remove(rutasABorrar);
      }

      setAnunciosAdmin((prev) => prev.filter((item) => item.id !== anuncio.id));
      onAnunciosChanged?.();
    } catch (err) {
      window.alert(
        `No se pudo eliminar el anuncio: ${err?.message || 'Error desconocido'}`
      );
    } finally {
      setEliminandoId(null);
    }
  };

  const navegarSeccion = (idSeccion) => {
    setSeccion(idSeccion);
    setSidebarAbiertoMovil(false);
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-light-primary" />
      </div>
    );
  }

  // Vista Login (Google OAuth + Correo y Contraseña)
  if (!session) {
    return (
      <section className="mx-auto w-full max-w-md py-gutter-xl px-4">
        <button
          type="button"
          onClick={onVolverPublico}
          className="mb-gutter-lg inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-primary hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a la radio en vivo
        </button>

        <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg lg:p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-md">
            <img
              src="/pwa-192x192.png"
              alt="El Ribereño"
              className="h-12 w-12 rounded-full object-contain bg-light-primary p-1 shadow-xs shrink-0"
            />
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Acceso a Cabina
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Inicia sesión con Google o con tu cuenta de administrador
              </p>
            </div>
          </div>

          {loginError && (
            <div className="flex items-start gap-gutter-sm rounded-sm border border-light-error/30 bg-light-error-container p-gutter-md font-body text-body-md text-light-on-error-container">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading || loginLoading}
            className="w-full inline-flex items-center justify-center gap-3 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-lg py-3 font-label text-label-lg text-light-on-surface hover:bg-light-surface-container-low transition-colors disabled:opacity-60 cursor-pointer shadow-2xs"
          >
            {googleLoading ? (
              <Loader2 className="h-5 w-5 animate-spin text-light-primary" />
            ) : (
              <GoogleLogoSvg />
            )}
            <span>Continuar con Google</span>
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-light-outline-variant" />
            <span className="mx-gutter-md shrink font-mono text-mono-sm text-light-on-surface-variant uppercase">
              o con correo
            </span>
            <div className="flex-grow border-t border-light-outline-variant" />
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@elribereno.pe"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                Contraseña
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface text-light-on-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading || googleLoading}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-light-primary px-gutter-lg py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loginLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              Ingresar con correo
            </button>
          </form>
        </div>
      </section>
    );
  }

  // Protección de rol: si un oyente normal intenta entrar a #admin
  if (session && !esAdmin) {
    return (
      <section className="mx-auto w-full max-w-md py-gutter-xl px-4">
        <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col items-center text-center gap-4">
          <span className="w-12 h-12 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" />
          </span>
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Acceso solo para Cabina
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Tu cuenta <strong>{session.user?.email}</strong> tiene perfil de
              oyente. Puedes personalizar colores, alertas y enviar saludos
              desde <strong>Mi Cuenta</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full pt-1">
            <button
              type="button"
              onClick={onVolverPublico}
              className="px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-sm transition-colors cursor-pointer"
            >
              Volver a la radio
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Métricas y cálculos del Panel Admin
  const totalCobrado = anunciosAdmin.reduce(
    (acc, item) => acc + (Number(item.monto_cobrado) || 0),
    0
  );
  const anunciosVigentes = anunciosAdmin.filter(
    (item) =>
      item.activo &&
      (!item.fecha_fin || new Date(item.fecha_fin).getTime() >= ahoraMs)
  );
  const anunciosVencidosCount = anunciosAdmin.length - anunciosVigentes.length;
  const programaActual = resolverProgramaActual(programacion, ahoraMs);

  const anunciosListaFiltrada = anunciosAdmin.filter((item) => {
    const vigente =
      item.activo &&
      (!item.fecha_fin || new Date(item.fecha_fin).getTime() >= ahoraMs);
    if (filtroEstadoAnuncios === 'vigentes') return vigente;
    if (filtroEstadoAnuncios === 'vencidos') return !vigente;
    return true;
  });

  const avatarUrl = session.user?.user_metadata?.avatar_url;
  const fullName = session.user?.user_metadata?.full_name || 'Administrador';

  const solicitudesPendientesCount = solicitudesAdmin.filter(
    (s) => s.estado !== 'atendida'
  ).length;

  const navItems = [
    {
      id: 'resumen',
      label: 'Resumen',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'anuncios',
      label: 'Anuncios',
      icon: Megaphone,
      badge: anunciosVigentes.length,
    },
    {
      id: 'solicitudes',
      label: 'Solicitudes',
      icon: Inbox,
      badge: solicitudesPendientesCount,
    },
    {
      id: 'yape',
      label: 'Saludos / Yape',
      icon: Gift,
      badge: null,
    },
    {
      id: 'tarifas',
      label: 'Tarifas / Precios',
      icon: Tag,
      badge: null,
    },
    {
      id: 'chat',
      label: 'Chat en Vivo',
      icon: MessageCircle,
      badge: chatActivo ? 'ON' : null,
    },
    {
      id: 'push',
      label: 'Alertas Push',
      icon: BellRing,
      badge: null,
    },
    {
      id: 'programacion',
      label: 'Programación',
      icon: Clock,
      badge: programacion?.length || 0,
    },
  ];

  const titulosSeccion = {
    resumen: {
      titulo: 'Resumen General',
      subtitulo: 'Métricas de pautas, estado actual de cabina y accesos rápidos.',
    },
    anuncios: {
      titulo: 'Gestión de Anuncios',
      subtitulo: 'Registra pautas por horas o días y administra los avisos vigentes.',
    },
    solicitudes: {
      titulo: 'Solicitudes de Anunciantes',
      subtitulo: 'Interesados que pidieron espacio publicitario desde la web.',
    },
    yape: {
      titulo: 'Saludos y QR de Yape',
      subtitulo: 'Configura tu QR de Yape, WhatsApp de cabina y revisa saludos recibidos.',
    },
    tarifas: {
      titulo: 'Tarifario y Precios',
      subtitulo: 'Administra precios de saludos, anuncios y perifoneos por días y veces al día.',
    },
    chat: {
      titulo: 'Chat en Vivo (Estilo YouTube Live)',
      subtitulo: 'Enciende o apaga la bandeja de mensajes en vivo y modera los saludos en tiempo real.',
    },
    push: {
      titulo: 'Alertas Web Push',
      subtitulo: 'Envía notificaciones instantáneas al celular de los vecinos suscritos.',
    },
    programacion: {
      titulo: 'Horarios y Programación',
      subtitulo: 'Configura días de semana, horarios y programas en emisión.',
    },
  };

  const renderSidebarContenido = () => (
    <div className="flex h-full flex-col justify-between bg-light-surface-container-lowest">
      <div>
        {/* Cabecera del Sidebar */}
        <div className="flex items-center justify-between border-b border-light-outline-variant px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="El Ribereño"
              className="h-9 w-9 shrink-0 rounded-full object-contain bg-light-primary p-0.5"
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-light-on-surface truncate">
                Cabina Admin
              </p>
              <span className="inline-flex items-center rounded-full bg-light-surface-variant px-2 py-0.5 font-mono text-[10px] font-bold text-light-primary">
                ROL: ADMIN
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarAbiertoMovil(false)}
            aria-label="Cerrar menú"
            className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Enlaces del Sidebar */}
        <nav aria-label="Menú de administración" className="p-3 flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const activo = seccion === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navegarSeccion(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 font-label text-sm transition-colors cursor-pointer ${
                  activo
                    ? 'bg-light-primary text-light-on-primary shadow-2xs'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== null && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                      activo
                        ? 'bg-white/20 text-white'
                        : 'bg-light-surface-variant text-light-primary'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Pie del Sidebar: Cuenta + Acciones */}
      <div className="border-t border-light-outline-variant p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-full object-cover border border-light-outline-variant"
            />
          ) : (
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-light-primary text-white">
              <ShieldCheck className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-label text-xs font-bold text-light-on-surface">
              {fullName}
            </p>
            <p className="truncate font-mono text-[10px] text-light-on-surface-variant">
              {session.user?.email}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={onVolverPublico}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-light-outline-variant bg-light-surface px-3 py-2 font-label text-xs text-light-on-surface hover:bg-light-surface-container cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Ver Radio Pública
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-light-secondary-container px-3 py-2 font-label text-xs text-light-on-secondary-container hover:opacity-90 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full bg-light-background">
      {/* Sidebar fijo en escritorio */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-light-outline-variant bg-light-surface-container-lowest">
        <div className="sticky top-0 h-dvh overflow-y-auto">
          {renderSidebarContenido()}
        </div>
      </aside>

      {/* Drawer Sidebar en móvil */}
      {sidebarAbiertoMovil && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-black/50 backdrop-blur-[1px]"
          onClick={() => setSidebarAbiertoMovil(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContenido()}
          </div>
        </div>
      )}

      {/* Contenido Principal del Dashboard */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar del Dashboard */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-light-outline-variant bg-light-surface-container-lowest/95 backdrop-blur-xs px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarAbiertoMovil(true)}
              aria-label="Abrir menú de cabina"
              className="lg:hidden inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-lg sm:text-headline-md text-light-on-surface truncate">
                {titulosSeccion[seccion].titulo}
              </h1>
              <p className="hidden sm:block font-body text-xs text-light-on-surface-variant truncate">
                {titulosSeccion[seccion].subtitulo}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSeccion('anuncios');
                abrirFormNuevoAnuncio();
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-3.5 py-2 font-label text-xs text-white hover:bg-light-primary-container cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Nuevo Anuncio</span>
            </button>
            <button
              type="button"
              onClick={() => setSeccion('push')}
              className="inline-flex items-center gap-1.5 rounded-full bg-live-signal px-3.5 py-2 font-label text-xs text-white hover:bg-light-secondary cursor-pointer"
            >
              <BellRing className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Alerta En Vivo</span>
            </button>
          </div>
        </header>

        {/* Cuerpo de la sección activa */}
        <div className="mx-auto w-full max-w-5xl p-4 sm:p-6 flex flex-col gap-6 pb-16">
          {/* ===================================================
              SECCIÓN 1: RESUMEN GENERAL
             =================================================== */}
          {seccion === 'resumen' && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold uppercase text-light-primary">
                      Recaudado
                    </span>
                    <DollarSign className="h-4 w-4 text-light-primary" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-light-on-surface">
                    S/ {totalCobrado.toFixed(2)}
                  </p>
                  <p className="mt-0.5 text-xs text-light-on-surface-variant">
                    Total histórico registrado
                  </p>
                </div>

                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold uppercase text-emerald-700">
                      Vigentes hoy
                    </span>
                    <Megaphone className="h-4 w-4 text-emerald-700" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-light-on-surface">
                    {anunciosVigentes.length}
                  </p>
                  <p className="mt-0.5 text-xs text-light-on-surface-variant">
                    Visibles en cartelera pública
                  </p>
                </div>

                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold uppercase text-light-on-surface-variant">
                      Vencidos
                    </span>
                    <Clock className="h-4 w-4 text-light-on-surface-variant" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-light-on-surface">
                    {anunciosVencidosCount}
                  </p>
                  <p className="mt-0.5 text-xs text-light-on-surface-variant">
                    De {anunciosAdmin.length} registros totales
                  </p>
                </div>

                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold uppercase text-light-secondary">
                      Programas
                    </span>
                    <Clock className="h-4 w-4 text-light-secondary" />
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-light-on-surface">
                    {programacion?.length || 0}
                  </p>
                  <p className="mt-0.5 text-xs text-light-on-surface-variant truncate">
                    Ahora: {programaActual.titulo}
                  </p>
                </div>
              </div>

              {/* Programa actual + Accesos rápidos */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5 flex flex-col justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-light-surface-variant px-2.5 py-0.5 font-mono text-[11px] font-bold text-light-primary">
                      PROGRAMA ACTUAL EN PORTADA
                    </span>
                    <h3 className="mt-2 font-headline text-headline-md text-light-on-surface">
                      {programaActual.titulo}
                    </h3>
                    <p className="mt-1 font-mono text-xs text-light-on-surface-variant">
                      {programaActual.diasTexto} · {programaActual.horario}
                    </p>
                    <p className="mt-1.5 font-body text-body-md text-light-on-surface-variant">
                      {programaActual.subtitulo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSeccion('programacion')}
                    className="self-start inline-flex items-center gap-1.5 rounded-full bg-light-surface-variant px-4 py-2 font-label text-xs text-light-primary hover:opacity-90 cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Administrar horarios y días
                  </button>
                </div>

                <div className="rounded-lg border border-live-signal/30 bg-light-secondary-container/25 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-live-signal px-2.5 py-0.5 font-mono text-[11px] font-bold text-white">
                      PERIFONEO EN VIVO
                    </span>
                    <h3 className="mt-2 font-headline text-headline-md text-light-on-surface">
                      Notificar a los vecinos suscritos
                    </h3>
                    <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
                      Avisa con un toque cuando inicies transmisión en directo o
                      un comunicado urgente por perifoneo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSeccion('push')}
                    className="self-start inline-flex items-center gap-1.5 rounded-full bg-live-signal px-4 py-2 font-label text-xs text-white hover:bg-light-secondary cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Ir a Alertas Push
                  </button>
                </div>
              </div>

              {/* Últimos anuncios publicados */}
              <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-title text-title-md text-light-on-surface">
                    Últimos anuncios registrados
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSeccion('anuncios')}
                    className="font-label text-xs text-light-primary hover:underline cursor-pointer"
                  >
                    Ver todos →
                  </button>
                </div>

                {anunciosAdmin.length === 0 ? (
                  <p className="py-4 text-sm text-light-on-surface-variant">
                    Aún no hay anuncios registrados.
                  </p>
                ) : (
                  <div className="divide-y divide-light-outline-variant/60">
                    {anunciosAdmin.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-label text-sm text-light-on-surface">
                            {item.titulo}
                          </p>
                          <p className="font-mono text-[11px] text-light-on-surface-variant">
                            {item.categoria} ·{' '}
                            {item.fecha_fin
                              ? formatearEstadoVigencia(item.fecha_fin, ahoraMs)
                                  .corto ||
                                formatearEstadoVigencia(item.fecha_fin, ahoraMs)
                                  .texto
                              : 'Sin vencimiento'}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold text-light-primary">
                          S/ {Number(item.monto_cobrado || 0).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ===================================================
              SECCIÓN 2: GESTIÓN DE ANUNCIOS
             =================================================== */}
          {seccion === 'anuncios' && (
            <>
              {formFeedback && (
                <div
                  className={`flex items-center justify-between gap-2 rounded-md border px-4 py-3 font-body text-body-md ${
                    formFeedback.tipo === 'ok'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-light-error/30 bg-light-error-container text-light-on-error-container'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {formFeedback.tipo === 'ok' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{formFeedback.texto}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormFeedback(null)}
                    className="text-xs opacity-70 hover:opacity-100 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Formulario plegable de Nuevo Anuncio */}
              {mostrarFormAnuncio && (
                <div className="rounded-lg border border-light-primary/30 bg-light-surface-container-lowest p-5 shadow-xs">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {editandoAnuncio ? (
                        <Pencil className="h-5 w-5 text-light-primary" />
                      ) : (
                        <Plus className="h-5 w-5 text-light-primary" />
                      )}
                      <h3 className="font-headline text-headline-md text-light-on-surface">
                        {editandoAnuncio
                          ? 'Editar Anuncio'
                          : 'Registrar Nuevo Anuncio Pagado'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={cerrarFormAnuncio}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <form
                    onSubmit={handleCrearAnuncio}
                    className="flex flex-col gap-4"
                  >
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                      <div className="sm:col-span-2 flex flex-col gap-1">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Título del anuncio *
                        </label>
                        <input
                          type="text"
                          required
                          value={form.titulo}
                          onChange={(e) =>
                            setForm({ ...form, titulo: e.target.value })
                          }
                          placeholder="Ej. Ferretería El Puerto — 20% dscto."
                          className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Categoría *
                        </label>
                        <select
                          value={form.categoria}
                          onChange={(e) =>
                            setForm({ ...form, categoria: e.target.value })
                          }
                          className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                        >
                          {CATEGORIAS_ANUNCIO.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="font-label text-label-sm text-light-on-surface">
                        Subtítulo (opcional · letra más pequeña)
                      </label>
                      <input
                        type="text"
                        value={form.subtitulo}
                        onChange={(e) =>
                          setForm({ ...form, subtitulo: e.target.value })
                        }
                        placeholder="Ej. Atención las 24 horas · Delivery gratis en toda la localidad"
                        className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Descripción completa *
                        </label>

                        {/* Barra de herramientas para estilizar texto */}
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              aplicarFormatoTexto('**', '**', 'negrita')
                            }
                            title="Negrita (**texto**)"
                            className="rounded-sm border border-light-outline-variant bg-light-surface px-2 py-1 text-xs font-extrabold text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                          >
                            B
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              aplicarFormatoTexto('*', '*', 'cursiva')
                            }
                            title="Cursiva (*texto*)"
                            className="rounded-sm border border-light-outline-variant bg-light-surface px-2 py-1 text-xs italic font-semibold text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                          >
                            I
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              aplicarFormatoTexto('__', '__', 'subrayado')
                            }
                            title="Subrayado (__texto__)"
                            className="rounded-sm border border-light-outline-variant bg-light-surface px-2 py-1 text-xs underline font-semibold text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                          >
                            U
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              aplicarFormatoTexto('==', '==', 'S/ 2.00')
                            }
                            title="Resaltar precio u oferta (==texto==)"
                            className="rounded-sm border border-amber-300 bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-200 cursor-pointer"
                          >
                            Resaltar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              aplicarFormatoTexto('\n## ', '', 'Sección')
                            }
                            title="Subtítulo interno (## texto)"
                            className="rounded-sm border border-light-outline-variant bg-light-surface px-2 py-1 text-[11px] font-semibold text-light-primary hover:bg-light-surface-container cursor-pointer"
                          >
                            Subtítulo
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              aplicarFormatoTexto('\n- ', '', 'Producto o servicio')
                            }
                            title="Lista con viñetas (- elemento)"
                            className="rounded-sm border border-light-outline-variant bg-light-surface px-2 py-1 text-[11px] font-semibold text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                          >
                            • Lista
                          </button>
                          <button
                            type="button"
                            onClick={() => setVerPreviewTexto((v) => !v)}
                            className={`rounded-sm px-2.5 py-1 text-[11px] font-label cursor-pointer ${
                              verPreviewTexto
                                ? 'bg-light-primary text-white'
                                : 'bg-light-surface-variant text-light-primary'
                            }`}
                          >
                            {verPreviewTexto ? 'Ocultar vista previa' : 'Vista previa'}
                          </button>
                        </div>
                      </div>

                      <textarea
                        ref={descripcionRef}
                        rows={4}
                        required
                        value={form.descripcion}
                        onChange={(e) =>
                          setForm({ ...form, descripcion: e.target.value })
                        }
                        placeholder="Usa los botones de arriba para poner **negritas**, *cursivas*, ==precios resaltados== o listas con - ..."
                        className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                      />

                      {verPreviewTexto && (
                        <div className="rounded-sm border border-light-primary/25 bg-white p-3.5">
                          <span className="mb-1.5 block font-mono text-[10px] uppercase text-light-primary">
                            Vista previa del texto
                          </span>
                          <TextoEstilizado
                            texto={form.descripcion}
                            className="font-body text-body-md text-light-on-surface-variant leading-relaxed"
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div className="flex flex-col gap-1">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Anunciante / Negocio
                        </label>
                        <input
                          type="text"
                          value={form.nombre_anunciante}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              nombre_anunciante: e.target.value,
                            })
                          }
                          placeholder="Ej. Multiservicios ARGON"
                          className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Dirección / Referencia
                        </label>
                        <input
                          type="text"
                          value={form.direccion}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              direccion: e.target.value,
                            })
                          }
                          placeholder="Ej. Calle Juan Rivas s/n - Frente a la plaza de armas"
                          className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">

                      <div className="flex flex-col gap-1">
                        <label className="font-label text-label-sm text-light-on-surface">
                          WhatsApp
                        </label>
                        <input
                          type="tel"
                          value={form.whatsapp_contacto}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              whatsapp_contacto: e.target.value,
                            })
                          }
                          placeholder="Ej. 987654321"
                          className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="font-label text-label-sm text-light-on-surface">
                          Monto cobrado (S/)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.50"
                          value={form.monto_cobrado}
                          onChange={(e) =>
                            setForm({ ...form, monto_cobrado: e.target.value })
                          }
                          placeholder="0.00"
                          className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="font-label text-label-sm text-light-on-surface">
                          {editandoAnuncio ? 'Renovar vigencia' : 'Vigencia'}
                        </label>
                        {editandoAnuncio && mantenerVigenciaActual ? (
                          <div className="flex items-center justify-between gap-2 rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2 text-xs text-light-on-surface-variant">
                            <span className="truncate">
                              Mantener actual
                            </span>
                            <button
                              type="button"
                              onClick={() => setMantenerVigenciaActual(false)}
                              className="shrink-0 font-label text-light-primary hover:underline cursor-pointer"
                            >
                              Cambiar
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-stretch gap-1.5">
                            <input
                              type="number"
                              min="1"
                              max={
                                form.duracion_unidad === 'horas' ? '720' : '365'
                              }
                              required
                              value={form.duracion_valor}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  duracion_valor: e.target.value,
                                })
                              }
                              className="w-18 rounded-sm border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                            />
                            <select
                              value={form.duracion_unidad}
                              onChange={(e) =>
                                setForm({
                                  ...form,
                                  duracion_unidad: e.target.value,
                                })
                              }
                              aria-label="Unidad de vigencia"
                              className="flex-1 rounded-sm border border-light-outline-variant bg-light-surface px-2.5 py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                            >
                              <option value="horas">Horas</option>
                              <option value="dias">Días</option>
                            </select>
                          </div>
                        )}
                      </div>
                    </div>

                    {(!editandoAnuncio || !mantenerVigenciaActual) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] text-light-on-surface-variant mr-1">
                          Atajos:
                        </span>
                        {ATAJOS_VIGENCIA.map((atajo) => {
                          const seleccionado =
                            form.duracion_valor === atajo.valor &&
                            form.duracion_unidad === atajo.unidad;
                          return (
                            <button
                              key={`${atajo.valor}-${atajo.unidad}`}
                              type="button"
                              onClick={() =>
                                setForm({
                                  ...form,
                                  duracion_valor: atajo.valor,
                                  duracion_unidad: atajo.unidad,
                                })
                              }
                              className={`rounded-full px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                                seleccionado
                                  ? 'bg-light-primary text-white font-bold'
                                  : 'border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:bg-light-surface-container'
                              }`}
                            >
                              {atajo.label}
                            </button>
                          );
                        })}
                        {editandoAnuncio && (
                          <button
                            type="button"
                            onClick={() => setMantenerVigenciaActual(true)}
                            className="ml-auto font-label text-xs text-light-on-surface-variant hover:underline cursor-pointer"
                          >
                            Conservar vencimiento original
                          </button>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div className="rounded-sm border border-dashed border-light-outline-variant bg-light-surface p-3 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 font-label text-xs text-light-on-surface">
                            <Image className="h-4 w-4 text-light-primary" />
                            Banner / Imagen (opcional)
                          </label>
                          {(imagenPreviewUrl || imagenExistenteUrl) && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSeleccionarImagen(null);
                                setImagenExistenteUrl(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-light-error-container px-2.5 py-0.5 font-label text-[11px] text-light-on-error-container hover:opacity-90 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                              Quitar
                            </button>
                          )}
                        </div>
                        <input
                          ref={imagenInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) =>
                            handleSeleccionarImagen(e.target.files?.[0] || null)
                          }
                          className="block w-full text-xs text-light-on-surface-variant file:mr-2.5 file:rounded-full file:border-0 file:bg-light-surface-variant file:px-3 file:py-1 file:font-label file:text-xs file:text-light-primary file:cursor-pointer"
                        />

                        {(imagenPreviewUrl || imagenExistenteUrl) && (
                          <div className="relative overflow-hidden rounded-md border border-light-outline-variant bg-gradient-to-br from-[#002275] to-light-primary p-2">
                            <img
                              src={imagenPreviewUrl || imagenExistenteUrl}
                              alt=""
                              aria-hidden="true"
                              className="absolute inset-0 h-full w-full object-cover scale-125 blur-xl opacity-40 pointer-events-none"
                            />
                            <div className="relative z-10 flex items-center justify-center">
                              <img
                                src={imagenPreviewUrl || imagenExistenteUrl}
                                alt="Vista previa del anuncio"
                                className="max-h-44 w-auto max-w-full rounded-xs object-contain shadow-md ring-1 ring-white/30"
                              />
                            </div>
                            <span className="absolute bottom-1.5 right-1.5 z-20 rounded-full bg-black/70 px-2 py-0.5 font-mono text-[10px] text-white">
                              {imagenFile
                                ? `Vista previa · ${(
                                    imagenFile.size / 1024
                                  ).toFixed(0)} KB`
                                : 'Imagen actual'}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="rounded-sm border border-dashed border-light-outline-variant bg-light-surface p-3 flex flex-col gap-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 font-label text-xs text-light-on-surface">
                            <Music className="h-4 w-4 text-light-secondary" />
                            Cuña MP3 / WAV (opcional)
                          </label>
                          {(audioPreviewUrl || audioExistenteUrl) && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSeleccionarAudio(null);
                                setAudioExistenteUrl(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-light-error-container px-2.5 py-0.5 font-label text-[11px] text-light-on-error-container hover:opacity-90 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                              Quitar
                            </button>
                          )}
                        </div>
                        <input
                          ref={audioInputRef}
                          type="file"
                          accept="audio/*,.mp3,.wav,.ogg,.m4a"
                          onChange={(e) =>
                            handleSeleccionarAudio(e.target.files?.[0] || null)
                          }
                          className="block w-full text-xs text-light-on-surface-variant file:mr-2.5 file:rounded-full file:border-0 file:bg-light-secondary-container file:px-3 file:py-1 file:font-label file:text-xs file:text-light-on-secondary-container file:cursor-pointer"
                        />

                        {(audioPreviewUrl || audioExistenteUrl) && (
                          <div className="flex flex-col gap-1.5">
                            <CunaAudioPlayer
                              anuncioId="preview-audio-admin"
                              audioUrl={audioPreviewUrl || audioExistenteUrl}
                              activeAudioId={previewAudioActivo}
                              onPlayCuna={(id) => setPreviewAudioActivo(id)}
                              variant="card"
                            />
                            <span className="self-end font-mono text-[10px] text-light-on-surface-variant">
                              {audioFile
                                ? `Vista previa · ${(
                                    audioFile.size / 1024
                                  ).toFixed(0)} KB`
                                : 'Audio actual'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-3.5 py-2 font-label text-xs text-light-on-surface cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.destacado}
                          onChange={(e) =>
                            setForm({ ...form, destacado: e.target.checked })
                          }
                          className="h-4 w-4 accent-light-primary"
                        />
                        <Sparkles className="h-3.5 w-3.5 text-light-secondary" />
                        Destacar como Patrocinado
                      </label>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={cerrarFormAnuncio}
                          className="rounded-full bg-light-surface-container-low px-4 py-2 font-label text-xs text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={guardandoAnuncio}
                          className="inline-flex items-center gap-1.5 rounded-full bg-light-primary px-5 py-2.5 font-label text-xs text-white hover:bg-light-primary-container disabled:opacity-60 cursor-pointer"
                        >
                          {guardandoAnuncio ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              {editandoAnuncio
                                ? 'Guardando...'
                                : 'Publicando...'}
                            </>
                          ) : editandoAnuncio ? (
                            <>
                              <Save className="h-3.5 w-3.5" />
                              Guardar Cambios
                            </>
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              Publicar Anuncio
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              )}

              {/* Barra de listado y filtros de Anuncios */}
              <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-light-outline-variant px-5 py-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'todos', label: `Todos (${anunciosAdmin.length})` },
                      {
                        id: 'vigentes',
                        label: `Vigentes (${anunciosVigentes.length})`,
                      },
                      {
                        id: 'vencidos',
                        label: `Vencidos (${anunciosVencidosCount})`,
                      },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFiltroEstadoAnuncios(tab.id)}
                        className={`rounded-full px-3 py-1 font-label text-xs transition-colors cursor-pointer ${
                          filtroEstadoAnuncios === tab.id
                            ? 'bg-light-primary text-white'
                            : 'bg-light-surface text-light-on-surface-variant hover:bg-light-surface-container'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={cargarAnunciosAdmin}
                      disabled={cargandoLista}
                      className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-xs text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          cargandoLista ? 'animate-spin' : ''
                        }`}
                      />
                      Actualizar
                    </button>
                    {!mostrarFormAnuncio && (
                      <button
                        type="button"
                        onClick={abrirFormNuevoAnuncio}
                        className="inline-flex items-center gap-1 rounded-full bg-light-primary px-3.5 py-1.5 font-label text-xs text-white hover:bg-light-primary-container cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Nuevo anuncio
                      </button>
                    )}
                  </div>
                </div>

                {cargandoLista && anunciosAdmin.length === 0 ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="h-6 w-6 animate-spin text-light-primary" />
                  </div>
                ) : anunciosListaFiltrada.length === 0 ? (
                  <p className="py-8 text-center font-body text-body-md text-light-on-surface-variant">
                    No hay anuncios en esta vista.
                  </p>
                ) : (
                  <div className="divide-y divide-light-outline-variant/70">
                    {anunciosListaFiltrada.map((item) => {
                      const vencido =
                        item.fecha_fin &&
                        new Date(item.fecha_fin).getTime() < ahoraMs;

                      return (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center hover:bg-light-surface/60"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            {item.imagen_url ? (
                              <img
                                src={item.imagen_url}
                                alt={item.titulo}
                                className="h-12 w-12 shrink-0 rounded-md object-cover border border-light-outline-variant"
                              />
                            ) : (
                              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-light-surface-variant text-light-primary">
                                <Megaphone className="h-5 w-5" />
                              </span>
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 font-label text-[11px] ${
                                    !item.activo || vencido
                                      ? 'bg-light-surface-container-high text-light-on-surface-variant'
                                      : 'bg-emerald-100 text-emerald-900'
                                  }`}
                                >
                                  {!item.activo
                                    ? 'Inactivo'
                                    : vencido
                                      ? 'Vencido'
                                      : 'Vigente'}
                                </span>
                                <span className="rounded-full bg-light-surface-variant px-2 py-0.5 font-label text-[11px] text-light-primary">
                                  {item.categoria}
                                </span>
                                {item.destacado && (
                                  <span className="rounded-full bg-light-secondary-container px-2 py-0.5 font-label text-[11px] text-light-on-secondary-container">
                                    Patrocinado
                                  </span>
                                )}
                                <span className="font-mono text-xs font-bold text-light-primary">
                                  S/ {Number(item.monto_cobrado || 0).toFixed(2)}
                                </span>
                              </div>

                              <p className="mt-0.5 truncate font-title text-sm font-bold text-light-on-surface">
                                {item.titulo}
                              </p>

                              <div className="flex flex-wrap items-center gap-x-2.5 text-[11px] font-mono text-light-on-surface-variant">
                                {item.nombre_anunciante && (
                                  <span>{item.nombre_anunciante}</span>
                                )}
                                {item.direccion && (
                                  <span>· {item.direccion}</span>
                                )}
                                {item.fecha_fin && (
                                  <span>
                                    Vence:{' '}
                                    {new Date(item.fecha_fin).toLocaleString(
                                      'es-PE',
                                      {
                                        day: '2-digit',
                                        month: '2-digit',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      }
                                    )}
                                  </span>
                                )}
                                {item.audio_url && <span>· Cuña MP3</span>}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() => abrirFormEditarAnuncio(item)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-light-surface-variant px-3.5 py-1.5 font-label text-xs text-light-primary hover:opacity-90 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Editar
                            </button>

                            <button
                              type="button"
                              onClick={() => handleEliminarAnuncio(item)}
                              disabled={eliminandoId === item.id}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-light-error-container px-3.5 py-1.5 font-label text-xs text-light-on-error-container hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            >
                              {eliminandoId === item.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                              Eliminar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ===================================================
              SECCIÓN 3: ALERTAS WEB PUSH (`notificar-vivo`)
             =================================================== */}
          {seccion === 'push' && (
            <div className="rounded-lg border-2 border-live-signal/30 bg-light-surface-container-lowest p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-live-signal text-white">
                  <BellRing className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Enviar Notificación Push a Todos los Vecinos
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Usa una plantilla rápida o personaliza el aviso para
                    disparar la función <code>notificar-vivo</code>.
                  </p>
                </div>
              </div>

              {/* Tipo de alerta (segmentación para usuarios logueados vs invitados) */}
              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-sm text-light-on-surface">
                  Audiencia / Tipo de notificación
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'en_vivo', label: '🔴 En Vivo (Todos + Invitados)' },
                    { id: 'anuncio', label: '📢 Nuevo Anuncio (Registrados)' },
                    { id: 'novedad', label: '📰 Novedad / Noticia (Registrados)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPushTipo(opt.id)}
                      className={`rounded-full px-3.5 py-1.5 font-label text-xs border transition-colors cursor-pointer ${
                        pushTipo === opt.id
                          ? 'bg-light-primary text-light-on-primary border-light-primary'
                          : 'bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Plantillas rápidas */}
              <div className="flex flex-wrap gap-2">
                {PLANTILLAS_PUSH.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setPushTipo(tpl.tipo || 'en_vivo');
                      setPushTitle(tpl.title);
                      setPushBody(tpl.body);
                    }}
                    className="rounded-full border border-light-outline-variant bg-light-surface px-3.5 py-1.5 font-label text-xs text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleEnviarAlertaVivo}
                className="flex flex-col gap-4"
              >
                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Título de la notificación
                  </label>
                  <input
                    type="text"
                    value={pushTitle}
                    onChange={(e) => setPushTitle(e.target.value)}
                    className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-live-signal focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Mensaje corto para los oyentes
                  </label>
                  <textarea
                    rows={3}
                    value={pushBody}
                    onChange={(e) => setPushBody(e.target.value)}
                    className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-3.5 py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-live-signal focus:outline-none"
                  />
                </div>

                {pushFeedback && (
                  <div
                    className={`flex items-center gap-2 rounded-sm border p-3.5 font-body text-body-md ${
                      pushFeedback.tipo === 'ok'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-light-error/30 bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {pushFeedback.tipo === 'ok' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0" />
                    )}
                    <span>{pushFeedback.texto}</span>
                  </div>
                )}

                <div>
                  <button
                    type="submit"
                    disabled={pushSending}
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-live-signal px-7 py-3 font-label text-label-lg text-white hover:bg-light-secondary transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {pushSending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Enviar Alerta ¡Estamos EN VIVO!
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ===================================================
              SECCIÓN 4: HORARIOS Y PROGRAMACIÓN (Lista compacta + Modal)
             =================================================== */}
          {seccion === 'programacion' && (
            <ProgramacionAdminEditor
              programacionInicial={programacion}
              onProgramacionUpdated={onProgramacionChanged}
            />
          )}

          {/* ===================================================
              SECCIÓN 5: SOLICITUDES DE ANUNCIANTES
             =================================================== */}
          {seccion === 'solicitudes' && (
            <SolicitudesAdminView
              solicitudes={solicitudesAdmin}
              cargando={cargandoSolicitudes}
              procesandoId={procesandoSolicitudId}
              onRefresh={cargarSolicitudesAdmin}
              onToggleEstado={handleToggleEstadoSolicitud}
              onEliminar={handleEliminarSolicitud}
            />
          )}

          {/* ===================================================
              SECCIÓN 6: SALUDOS Y CONFIGURACIÓN YAPE
             =================================================== */}
          {seccion === 'yape' && <YapeAdminView />}

          {/* ===================================================
              SECCIÓN 7: TARIFARIO Y PRECIOS
             =================================================== */}
          {seccion === 'tarifas' && <TarifasAdminView />}

          {/* ===================================================
              SECCIÓN 8: CHAT EN VIVO (CONTROL ON/OFF + MODERACIÓN)
             =================================================== */}
          {seccion === 'chat' && (
            <ChatAdminView
              session={session}
              onChatEstadoCambio={onChatConfigChanged}
            />
          )}
        </div>
      </div>
    </div>
  );
}
