import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Image,
  Loader2,
  LogOut,
  Megaphone,
  Music,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { iniciarSesionConGoogle, supabase } from '../lib/supabase';
import { CATEGORIAS_ANUNCIO } from '../constants/categorias';
import { formatearEstadoVigencia } from '../utils/tiempoVigencia';
import ProgramacionAdminEditor from './ProgramacionAdminEditor';

const FORM_INICIAL = {
  titulo: '',
  descripcion: '',
  categoria: 'General',
  whatsapp_contacto: '',
  nombre_anunciante: '',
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

export default function AdminPanel({
  session,
  checkingAuth,
  programacion,
  onProgramacionChanged,
  onVolverPublico,
  onAnunciosChanged,
}) {
  const [adminTab, setAdminTab] = useState('anuncios'); // 'anuncios' | 'programacion'

  // Estado Login (Google + Email/Password)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Estado Notificación Push En Vivo
  const [pushTitle, setPushTitle] = useState(
    '🔴 ¡Radioparlantes el Ribereño EN VIVO!'
  );
  const [pushBody, setPushBody] = useState(
    'Inició el perifoneo en vivo con comunicados importantes de la comunidad. ¡Toca aquí para escuchar ahora!'
  );
  const [pushSending, setPushSending] = useState(false);
  const [pushFeedback, setPushFeedback] = useState(null);

  // Estado Formulario y Listado de Anuncios Admin
  const [form, setForm] = useState(FORM_INICIAL);
  const [imagenFile, setImagenFile] = useState(null);
  const [audioFile, setAudioFile] = useState(null);
  const imagenInputRef = useRef(null);
  const audioInputRef = useRef(null);

  const [guardandoAnuncio, setGuardandoAnuncio] = useState(false);
  const [formFeedback, setFormFeedback] = useState(null);

  const [anunciosAdmin, setAnunciosAdmin] = useState([]);
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());
  const [cargandoLista, setCargandoLista] = useState(false);
  const [eliminandoId, setEliminandoId] = useState(null);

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
    }, 0);
    return () => window.clearTimeout(id);
  }, [session, cargarAnunciosAdmin]);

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

  const subirArchivoMedia = async (file, carpeta) => {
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
      let imagen_url = null;
      let audio_url = null;

      if (imagenFile) {
        imagen_url = await subirArchivoMedia(imagenFile, 'imagenes');
      }
      if (audioFile) {
        audio_url = await subirArchivoMedia(audioFile, 'audios');
      }

      const cantidad = Math.max(
        1,
        Number.parseFloat(form.duracion_valor) || 1
      );
      const esPorHoras = form.duracion_unidad === 'horas';
      const msDuracion = esPorHoras
        ? cantidad * 60 * 60 * 1000
        : cantidad * 24 * 60 * 60 * 1000;

      const fechaInicio = new Date();
      const fechaFin = new Date(fechaInicio.getTime() + msDuracion);
      const montoNumerico = Number.parseFloat(form.monto_cobrado) || 0;

      const nuevoAnuncio = {
        titulo: form.titulo.trim(),
        descripcion: form.descripcion.trim(),
        categoria: form.categoria,
        imagen_url,
        audio_url,
        whatsapp_contacto: form.whatsapp_contacto.trim() || null,
        nombre_anunciante: form.nombre_anunciante.trim() || null,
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

      setForm(FORM_INICIAL);
      setImagenFile(null);
      setAudioFile(null);
      if (imagenInputRef.current) imagenInputRef.current.value = '';
      if (audioInputRef.current) audioInputRef.current.value = '';

      setFormFeedback({
        tipo: 'ok',
        texto: `Anuncio publicado correctamente por ${cantidad} ${
          esPorHoras ? 'hora(s)' : 'día(s)'
        }.`,
      });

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
      <section className="mx-auto w-full max-w-md py-gutter-xl">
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
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-light-surface-variant text-light-primary">
              <span
                className="material-symbols-outlined"
                style={{ fontSize: '22px' }}
              >
                admin_panel_settings
              </span>
            </span>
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

          {/* Botón Principal: Login con Google (Supabase OAuth) */}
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

          {/* Formulario tradicional Email / Password */}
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

  // Cálculos financieros y de vigencia
  const totalCobrado = anunciosAdmin.reduce(
    (acc, item) => acc + (Number(item.monto_cobrado) || 0),
    0
  );
  const anunciosVigentesCount = anunciosAdmin.filter(
    (item) =>
      item.activo &&
      (!item.fecha_fin || new Date(item.fecha_fin).getTime() >= ahoraMs)
  ).length;

  const avatarUrl = session.user?.user_metadata?.avatar_url;
  const fullName = session.user?.user_metadata?.full_name;

  return (
    <section className="flex flex-col gap-gutter-xl py-gutter-md">
      {/* Cabecera Admin */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface p-gutter-lg">
        <div className="flex items-center gap-gutter-md">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName || 'Avatar'}
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-full object-cover border border-light-outline-variant"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-light-primary text-light-on-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
          )}
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {fullName
                ? `Cabina · ${fullName}`
                : 'Cabina de Administración'}
            </h2>
            <p className="font-mono text-mono-sm text-light-on-surface-variant">
              {session.user?.email}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button
            type="button"
            onClick={onVolverPublico}
            className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container-low transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Ver Radio Pública
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container px-gutter-md py-2 font-label text-label-sm text-light-on-secondary-container hover:opacity-90 transition-opacity cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Cerrar sesión
          </button>
        </div>
      </div>

      {/* Selector de Pestañas dentro del Panel Admin */}
      <div className="flex flex-wrap items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface p-1.5 self-start">
        <button
          type="button"
          onClick={() => setAdminTab('anuncios')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 font-label text-label-lg transition-colors cursor-pointer ${
            adminTab === 'anuncios'
              ? 'bg-light-primary text-light-on-primary shadow-xs'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <Megaphone className="h-4 w-4" />
          Anuncios y Alertas Push
        </button>
        <button
          type="button"
          onClick={() => setAdminTab('programacion')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 font-label text-label-lg transition-colors cursor-pointer ${
            adminTab === 'programacion'
              ? 'bg-light-primary text-light-on-primary shadow-xs'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <Clock className="h-4 w-4" />
          Horarios y Programación
        </button>
      </div>

      {adminTab === 'programacion' ? (
        <ProgramacionAdminEditor
          programacionInicial={programacion}
          onProgramacionUpdated={onProgramacionChanged}
        />
      ) : (
        <>
          {/* Resumen de ingresos en Soles y métricas */}
      <div className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-3">
        <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg">
          <span className="font-mono text-mono-sm text-light-primary uppercase">
            Total Recaudado
          </span>
          <p className="mt-2 font-display text-headline-lg text-light-on-surface">
            S/ {totalCobrado.toFixed(2)}
          </p>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            Suma acumulada de pautas registradas
          </p>
        </div>

        <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg">
          <span className="font-mono text-mono-sm text-light-secondary uppercase">
            Anuncios Vigentes
          </span>
          <p className="mt-2 font-display text-headline-lg text-light-on-surface">
            {anunciosVigentesCount}
          </p>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            Visibles hoy en la grilla pública
          </p>
        </div>

        <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg">
          <span className="font-mono text-mono-sm text-light-on-surface-variant uppercase">
            Total Histórico
          </span>
          <p className="mt-2 font-display text-headline-lg text-light-on-surface">
            {anunciosAdmin.length}
          </p>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            Incluye anuncios activos y vencidos
          </p>
        </div>
      </div>

      {/* Bloque Rojo: Invocar Edge Function `notificar-vivo` */}
      <div className="rounded-md border-2 border-live-signal/30 bg-light-secondary-container/35 p-gutter-lg">
        <div className="mb-gutter-md flex items-start gap-gutter-md">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-live-signal text-on-live-signal">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-title text-title-md text-light-on-surface">
              Notificar Transmisión de Perifoneo en Vivo
            </h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Dispara la Edge Function <code>notificar-vivo</code> para avisar a
              todos los celulares suscritos con Web Push.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleEnviarAlertaVivo}
          className="flex flex-col gap-gutter-md"
        >
          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                Título de la alerta
              </label>
              <input
                type="text"
                value={pushTitle}
                onChange={(e) => setPushTitle(e.target.value)}
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-live-signal focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                Mensaje para los vecinos
              </label>
              <input
                type="text"
                value={pushBody}
                onChange={(e) => setPushBody(e.target.value)}
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2 font-body text-base sm:text-body-md text-light-on-surface focus:border-live-signal focus:outline-none"
              />
            </div>
          </div>

          {pushFeedback && (
            <div
              className={`flex items-center gap-gutter-sm rounded-sm border p-gutter-md font-body text-body-md ${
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
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-live-signal px-gutter-xl py-3 font-label text-label-lg text-on-live-signal hover:bg-light-secondary transition-colors disabled:opacity-60 cursor-pointer"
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

      {/* Formulario para Registrar Nuevo Anuncio Pagado */}
      <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg">
        <div className="mb-gutter-lg flex items-center gap-gutter-sm">
          <Plus className="h-5 w-5 text-light-primary" />
          <h3 className="font-headline text-headline-md text-light-on-surface">
            Registrar Nuevo Anuncio Pagado
          </h3>
        </div>

        <form
          onSubmit={handleCrearAnuncio}
          className="flex flex-col gap-gutter-md"
        >
          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-3">
            <div className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                Título del anuncio *
              </label>
              <input
                type="text"
                required
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                placeholder="Ej. Ferretería El Puerto — 20% dscto. en pinturas"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                Categoría *
              </label>
              <select
                value={form.categoria}
                onChange={(e) =>
                  setForm({ ...form, categoria: e.target.value })
                }
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              >
                {CATEGORIAS_ANUNCIO.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label className="font-label text-label-lg text-light-on-surface">
              Descripción completa *
            </label>
            <textarea
              rows={3}
              required
              value={form.descripcion}
              onChange={(e) =>
                setForm({ ...form, descripcion: e.target.value })
              }
              placeholder="Ofertas, horarios, dirección o detalles del comunicado..."
              className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                Anunciante / Dirección
              </label>
              <input
                type="text"
                value={form.nombre_anunciante}
                onChange={(e) =>
                  setForm({ ...form, nombre_anunciante: e.target.value })
                }
                placeholder="Ej. Av. Costanera 420"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                WhatsApp de contacto
              </label>
              <input
                type="tel"
                value={form.whatsapp_contacto}
                onChange={(e) =>
                  setForm({ ...form, whatsapp_contacto: e.target.value })
                }
                placeholder="Ej. 987654321"
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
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
                className="w-full rounded-sm border border-light-outline-variant bg-light-surface px-gutter-md py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label className="font-label text-label-lg text-light-on-surface">
                Vigencia (horas o días)
              </label>
              <div className="flex items-stretch gap-1.5">
                <input
                  type="number"
                  min="1"
                  max={form.duracion_unidad === 'horas' ? '720' : '365'}
                  required
                  value={form.duracion_valor}
                  onChange={(e) =>
                    setForm({ ...form, duracion_valor: e.target.value })
                  }
                  className="w-20 rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                />
                <select
                  value={form.duracion_unidad}
                  onChange={(e) =>
                    setForm({ ...form, duracion_unidad: e.target.value })
                  }
                  aria-label="Unidad de vigencia"
                  className="flex-1 rounded-sm border border-light-outline-variant bg-light-surface px-3 py-2.5 font-body text-base sm:text-body-md text-light-on-surface focus:border-light-primary focus:outline-none"
                >
                  <option value="horas">Horas</option>
                  <option value="dias">Días</option>
                </select>
              </div>
            </div>
          </div>

          {/* Atajos rápidos de duración (por horas o por días) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] text-light-on-surface-variant mr-1">
              Duración rápida:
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
                      ? 'bg-light-primary text-light-on-primary font-bold'
                      : 'border border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:bg-light-surface-container'
                  }`}
                >
                  {atajo.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
            <div className="rounded-sm border border-dashed border-light-outline-variant bg-light-surface p-gutter-md">
              <label className="mb-1.5 flex items-center gap-1.5 font-label text-label-lg text-light-on-surface">
                <Image className="h-4 w-4 text-light-primary" />
                Banner / Imagen (opcional)
              </label>
              <input
                ref={imagenInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => setImagenFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-light-on-surface-variant file:mr-3 file:rounded-full file:border-0 file:bg-light-surface-variant file:px-3.5 file:py-1.5 file:font-label file:text-label-sm file:text-light-primary hover:file:opacity-90 file:cursor-pointer"
              />
            </div>

            <div className="rounded-sm border border-dashed border-light-outline-variant bg-light-surface p-gutter-md">
              <label className="mb-1.5 flex items-center gap-1.5 font-label text-label-lg text-light-on-surface">
                <Music className="h-4 w-4 text-light-secondary" />
                Cuña de audio MP3 / WAV (opcional)
              </label>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.m4a"
                onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-light-on-surface-variant file:mr-3 file:rounded-full file:border-0 file:bg-light-secondary-container file:px-3.5 file:py-1.5 file:font-label file:text-label-sm file:text-light-on-secondary-container hover:file:opacity-90 file:cursor-pointer"
              />
            </div>
          </div>

          <label className="self-start inline-flex items-center gap-2.5 rounded-full border border-light-outline-variant bg-light-surface px-gutter-md py-2 font-label text-label-sm text-light-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={form.destacado}
              onChange={(e) =>
                setForm({ ...form, destacado: e.target.checked })
              }
              className="h-4 w-4 accent-light-primary"
            />
            <Sparkles className="h-4 w-4 text-light-secondary" />
            Destacar como Patrocinado (aparece primero en la grilla)
          </label>

          {formFeedback && (
            <div
              className={`flex items-center gap-gutter-sm rounded-sm border p-gutter-md font-body text-body-md ${
                formFeedback.tipo === 'ok'
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-light-error/30 bg-light-error-container text-light-on-error-container'
              }`}
            >
              {formFeedback.tipo === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{formFeedback.texto}</span>
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={guardandoAnuncio}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary px-gutter-xl py-3 font-label text-label-lg text-light-on-primary hover:bg-light-primary-container transition-colors disabled:opacity-60 cursor-pointer"
            >
              {guardandoAnuncio ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Subiendo y publicando...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Publicar Anuncio
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Listado Administrativo para Eliminar Anuncios */}
      <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg">
        <div className="mb-gutter-md flex items-center justify-between gap-gutter-sm">
          <h3 className="font-headline text-headline-md text-light-on-surface">
            Anuncios Registrados ({anunciosAdmin.length})
          </h3>
          <button
            type="button"
            onClick={cargarAnunciosAdmin}
            disabled={cargandoLista}
            className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface px-gutter-md py-1.5 font-label text-label-sm text-light-on-surface hover:bg-light-surface-container cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${cargandoLista ? 'animate-spin' : ''}`}
            />
            Actualizar
          </button>
        </div>

        {cargandoLista && anunciosAdmin.length === 0 ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-light-primary" />
          </div>
        ) : anunciosAdmin.length === 0 ? (
          <p className="py-6 text-center font-body text-body-md text-light-on-surface-variant">
            Aún no hay anuncios registrados en la base de datos.
          </p>
        ) : (
          <div className="divide-y divide-light-outline-variant">
            {anunciosAdmin.map((item) => {
              const vencido =
                item.fecha_fin &&
                new Date(item.fecha_fin).getTime() < ahoraMs;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-gutter-sm py-gutter-md sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 font-label text-label-sm ${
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

                      <span className="rounded-full bg-light-surface-variant px-2.5 py-0.5 font-label text-label-sm text-light-primary">
                        {item.categoria}
                      </span>

                      {item.destacado && (
                        <span className="rounded-full bg-light-secondary-container px-2.5 py-0.5 font-label text-label-sm text-light-on-secondary-container">
                          Patrocinado
                        </span>
                      )}

                      <span className="font-mono text-mono-sm font-bold text-light-primary">
                        S/ {Number(item.monto_cobrado || 0).toFixed(2)}
                      </span>
                    </div>

                    <p className="mt-1 truncate font-title text-title-md text-light-on-surface">
                      {item.titulo}
                    </p>

                    <div className="mt-0.5 flex flex-wrap items-center gap-3 font-mono text-mono-sm text-light-on-surface-variant">
                      {item.nombre_anunciante && (
                        <span>{item.nombre_anunciante}</span>
                      )}
                      {item.fecha_fin && (
                        <span>
                          Vence:{' '}
                          {new Date(item.fecha_fin).toLocaleString('es-PE', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          ({formatearEstadoVigencia(item.fecha_fin, ahoraMs).corto ||
                            formatearEstadoVigencia(item.fecha_fin, ahoraMs).texto})
                        </span>
                      )}
                      {item.imagen_url && <span>· Imagen</span>}
                      {item.audio_url && <span>· Cuña MP3</span>}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEliminarAnuncio(item)}
                    disabled={eliminandoId === item.id}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-light-error-container px-gutter-md py-2 font-label text-label-sm text-light-on-error-container hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    {eliminandoId === item.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Eliminar
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
        </>
      )}
    </section>
  );
}
