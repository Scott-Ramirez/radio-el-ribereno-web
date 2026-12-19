import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import {
  sincronizarPreferenciasPush,
  supabase,
  suscribirNotificacionesPush,
  verificarSuscripcionExistente,
} from './lib/supabase';
import {
  actualizarPerfilUsuario,
  cargarOCrearPerfil,
  esUsuarioAdmin,
} from './lib/usuario';
import { aplicarTemaEnDocumento, leerTemaLocal } from './lib/temas';
import {
  cargarConfigChat,
  CHAT_CONFIG_DEFAULT,
  suscribirChatRealtime,
} from './lib/chatVivo';
import {
  cargarConfigLanzamiento,
  LANZAMIENTO_DEFAULT,
} from './lib/lanzamiento';
import PreLanzamientoScreen from './components/PreLanzamientoScreen';
import CabinaLoginView from './components/CabinaLoginView';
import {
  cargarProgramacionRadio,
  estaBloqueEnEmision,
  formatearDiasBloque,
  obtenerTextoHorarioBloque,
  PROGRAMACION_DEFAULT,
  resolverProgramaActual,
} from './lib/programacion';
import { CATEGORIAS_FILTRO, ICONO_CATEGORIA } from './constants/categorias';
import { useLiveStream } from './hooks/useLiveStream';
import { usePwaInstall } from './hooks/usePwaInstall';
import LivePlayerBar from './components/LivePlayerBar';
import RadioHeroPlayer from './components/RadioHeroPlayer';
import AnuncioCard from './components/AnuncioCard';
import AnunciosCarousel from './components/AnunciosCarousel';

const ImagenLightboxModal = lazy(
  () => import('./components/ImagenLightboxModal')
);
const AdminPanel = lazy(() => import('./components/AdminPanel'));
const AnunciateModal = lazy(() => import('./components/AnunciateModal'));
const InstallPwaModal = lazy(() => import('./components/InstallPwaModal'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const MiCuentaDrawer = lazy(() => import('./components/MiCuentaDrawer'));
const SaludoYapeModal = lazy(() => import('./components/SaludoYapeModal'));
const ChatEnVivoWidget = lazy(() => import('./components/ChatEnVivoWidget'));

const STREAM_URL = import.meta.env.VITE_STREAM_URL;
const ICECAST_STATUS_URL = import.meta.env.VITE_ICECAST_STATUS_URL;

function resolverVistaDesdeHash() {
  const hash = window.location.hash;
  if (hash === '#admin') return 'admin';
  if (hash === '#cabina-login') return 'cabina-login';
  if (hash === '#cartelera' || hash === '#anuncios') return 'cartelera';
  if (hash === '#programacion' || hash === '#perifoneo') return 'programacion';
  return 'en-vivo';
}

function parsearEstadoIcecast(json) {
  const rawSource = json?.icestats?.source;
  if (!rawSource) {
    return { activo: false, listeners: undefined, title: '' };
  }

  const listaFuentes = Array.isArray(rawSource) ? rawSource : [rawSource];
  const fuenteActiva =
    listaFuentes.find((src) =>
      String(src?.listenurl || src?.server_name || '').includes('envivo')
    ) || listaFuentes[0];

  if (!fuenteActiva || (!fuenteActiva.listenurl && !fuenteActiva.server_name)) {
    return { activo: false, listeners: undefined, title: '' };
  }

  return {
    activo: true,
    listeners:
      typeof fuenteActiva.listeners === 'number'
        ? fuenteActiva.listeners
        : undefined,
    title:
      fuenteActiva.title ||
      fuenteActiva.server_description ||
      fuenteActiva.server_name ||
      '',
  };
}

export default function App() {
  const [vistaActiva, setVistaActiva] = useState(() =>
    resolverVistaDesdeHash()
  );
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cuentaDrawerOpen, setCuentaDrawerOpen] = useState(false);
  const [cuentaDrawerTab, setCuentaDrawerTab] = useState('colores');
  const [saludoYapeOpen, setSaludoYapeOpen] = useState(false);
  const [chatConfig, setChatConfig] = useState(CHAT_CONFIG_DEFAULT);
  const [chatAbierto, setChatAbierto] = useState(false);
  const [lanzamientoConfig, setLanzamientoConfig] =
    useState(LANZAMIENTO_DEFAULT);
  const [lightboxAnuncio, setLightboxAnuncio] = useState(null);
  const [ocultarBannerInstalar, setOcultarBannerInstalar] = useState(false);
  const [heroMinimizado, setHeroMinimizado] = useState(false);
  const [pasoHeroScroll, setPasoHeroScroll] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setPasoHeroScroll(window.scrollY > window.innerHeight * 0.45);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const {
    isInstalled: pwaInstalada,
    isIOS,
    showFallbackModal: installModalOpen,
    closeFallbackModal: closeInstallModal,
    triggerInstall,
  } = usePwaInstall();

  // Sesión Supabase (Google OAuth + Email/Password) + Perfil y Tema
  const [session, setSession] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [perfilUsuario, setPerfilUsuario] = useState(null);
  const [temaActivo, setTemaActivo] = useState(() => leerTemaLocal());

  // Reloj de referencia actualizado cada 60s + Programación dinámica
  const [ahoraMs, setAhoraMs] = useState(() => Date.now());
  const [programacion, setProgramacion] = useState(PROGRAMACION_DEFAULT);

  // Estado Icecast2
  const [isLiveOnIcecast, setIsLiveOnIcecast] = useState(false);
  const [liveInfo, setLiveInfo] = useState({ listeners: undefined, title: '' });

  // Estado Web Push
  const [pushSuscrito, setPushSuscrito] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushBanner, setPushBanner] = useState(null);

  // Estado de Cartelera de Anuncios
  const [anunciosRaw, setAnunciosRaw] = useState([]);
  const [cargandoAnuncios, setCargandoAnuncios] = useState(true);
  const [errorAnuncios, setErrorAnuncios] = useState('');
  const [categoriaActiva, setCategoriaActiva] = useState('Todas');
  const [busqueda, setBusqueda] = useState('');

  const bloqueActual = resolverProgramaActual(programacion, ahoraMs);
  const tituloProgramaMostrar = liveInfo.title || bloqueActual.titulo;

  // Coordinación entre cuñas grabadas y stream en vivo
  const [activeCunaId, setActiveCunaId] = useState(null);
  const limpiarCunaActiva = useCallback(() => setActiveCunaId(null), []);

  const {
    audioRef,
    isPlaying,
    isLoading,
    volumePct,
    elapsedSeconds,
    errorMsg,
    togglePlayback,
    stopStream,
    changeVolumePct,
    toggleMute,
    handleAudioPlaying,
    handleAudioPause,
    handleAudioError,
  } = useLiveStream(
    STREAM_URL,
    isLiveOnIcecast,
    limpiarCunaActiva,
    tituloProgramaMostrar
  );

  // Reloj cada 60s para actualizar programa en emisión y anuncios por horas
  useEffect(() => {
    const timer = window.setInterval(() => {
      setAhoraMs(Date.now());
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  // Carga inicial de programación editable desde Supabase
  useEffect(() => {
    cargarProgramacionRadio().then((bloques) => {
      setProgramacion(bloques);
    });
    cargarConfigLanzamiento().then((cfg) => {
      setLanzamientoConfig(cfg);
    });
  }, []);

  // Estado del Chat en Vivo (Realtime para aparecer/desaparecer al instante cuando el Admin lo encienda)
  useEffect(() => {
    let cancelado = false;
    cargarConfigChat().then(({ config }) => {
      if (!cancelado) {
        setChatConfig(config);
      }
    });

    const desuscribir = suscribirChatRealtime({
      canalId: 'chat-config-global',
      onConfigChange: (nuevaCfg) => {
        setChatConfig(nuevaCfg);
        if (!nuevaCfg.activo) {
          setChatAbierto(false);
        }
      },
    });

    return () => {
      cancelado = true;
      desuscribir();
    };
  }, []);

  // Gestión de sesión Supabase y retorno post-Google OAuth
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setCheckingAuth(false);

      if (
        data.session &&
        window.sessionStorage.getItem('ribereno_post_oauth') === 'admin'
      ) {
        window.sessionStorage.removeItem('ribereno_post_oauth');
        window.location.hash = '#admin';
        setVistaActiva('admin');
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      if (
        currentSession &&
        window.sessionStorage.getItem('ribereno_post_oauth') === 'admin'
      ) {
        window.sessionStorage.removeItem('ribereno_post_oauth');
        window.location.hash = '#admin';
        setVistaActiva('admin');
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Aplicar tema de color en el documento
  useEffect(() => {
    aplicarTemaEnDocumento(temaActivo);
  }, [temaActivo]);

  // Cargar o crear perfil de usuario al iniciar/cerrar sesión
  useEffect(() => {
    let cancelado = false;

    if (!session?.user) {
      const id = window.setTimeout(() => {
        if (!cancelado) {
          setPerfilUsuario(null);
          setTemaActivo('ribereno');
        }
      }, 0);
      return () => {
        cancelado = true;
        window.clearTimeout(id);
      };
    }

    cargarOCrearPerfil(session.user).then((perfil) => {
      if (cancelado || !perfil) return;
      setPerfilUsuario(perfil);
      if (perfil.tema_color) {
        setTemaActivo(perfil.tema_color);
      }
      sincronizarPreferenciasPush(session.user.id, {
        notif_en_vivo: perfil.notif_en_vivo ?? true,
        notif_anuncios: perfil.notif_anuncios ?? true,
        notif_novedades: perfil.notif_novedades ?? true,
      });
    });

    return () => {
      cancelado = true;
    };
  }, [session]);

  useEffect(() => {
    const onHashChange = () => {
      setVistaActiva(resolverVistaDesdeHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const cambiarVista = (nuevaVista) => {
    if (nuevaVista === 'en-vivo') {
      if (window.location.hash) {
        window.history.pushState(
          '',
          document.title,
          window.location.pathname + window.location.search
        );
      }
    } else {
      window.location.hash = `#${nuevaVista}`;
    }
    setVistaActiva(nuevaVista);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Monitoreo periódico de Icecast2 (`status-json.xsl`)
  useEffect(() => {
    if (!ICECAST_STATUS_URL) return undefined;
    let cancelado = false;

    const consultarIcecast = async () => {
      try {
        const res = await fetch(
          `${ICECAST_STATUS_URL}${
            ICECAST_STATUS_URL.includes('?') ? '&' : '?'
          }t=${Date.now()}`,
          { cache: 'no-store' }
        );
        if (!res.ok) throw new Error('Estado no disponible');
        const json = await res.json();
        if (cancelado) return;

        const estado = parsearEstadoIcecast(json);
        setIsLiveOnIcecast(estado.activo);
        setLiveInfo({ listeners: estado.listeners, title: estado.title });
      } catch {
        if (!cancelado) {
          setIsLiveOnIcecast(false);
        }
      }
    };

    consultarIcecast();
    const timer = window.setInterval(consultarIcecast, 15000);

    return () => {
      cancelado = true;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    verificarSuscripcionExistente().then((res) => {
      if (res.suscrito) {
        setPushSuscrito(true);
      }
    });
  }, []);

  // Carga de anuncios vigentes desde Supabase
  const cargarAnunciosPublicos = useCallback(async () => {
    setCargandoAnuncios(true);
    setErrorAnuncios('');

    const { data, error } = await supabase
      .from('anuncios')
      .select('*')
      .eq('activo', true)
      .order('destacado', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      setErrorAnuncios(
        'No se pudieron cargar los anuncios en este momento. Intenta actualizar la página.'
      );
      setCargandoAnuncios(false);
      return;
    }

    setAnunciosRaw(data || []);
    setAhoraMs(Date.now());
    setCargandoAnuncios(false);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      cargarAnunciosPublicos();
    }, 0);
    return () => window.clearTimeout(id);
  }, [cargarAnunciosPublicos]);

  const handleActivarNotificaciones = async () => {
    setPushBanner(null);
    setPushLoading(true);
    try {
      await suscribirNotificacionesPush({
        userId: session?.user?.id || null,
        preferencias: perfilUsuario
          ? {
              notif_en_vivo: perfilUsuario.notif_en_vivo ?? true,
              notif_anuncios: perfilUsuario.notif_anuncios ?? true,
              notif_novedades: perfilUsuario.notif_novedades ?? true,
            }
          : null,
      });
      setPushSuscrito(true);
      setPushBanner({
        tipo: 'ok',
        texto: session?.user
          ? '¡Alertas activadas! Recibirás avisos en vivo, nuevos anuncios y novedades según tus preferencias.'
          : '¡Alertas En Vivo activadas! Inicia sesión si deseas recibir también nuevos anuncios y noticias.',
      });
    } catch (err) {
      setPushBanner({
        tipo: 'error',
        texto:
          err?.message ||
          'No se pudieron habilitar las notificaciones en este navegador.',
      });
    } finally {
      setPushLoading(false);
    }
  };

  const handleCambiarTema = async (nuevoTema) => {
    setTemaActivo(nuevoTema);
    if (session?.user?.id) {
      setPerfilUsuario((prev) =>
        prev ? { ...prev, tema_color: nuevoTema } : prev
      );
      await actualizarPerfilUsuario(session.user.id, {
        tema_color: nuevoTema,
      });
    }
  };

  const handleCambiarPreferenciaPush = async (campo, nuevoValor) => {
    if (!session?.user?.id) return;
    const actualizado = {
      notif_en_vivo: perfilUsuario?.notif_en_vivo ?? true,
      notif_anuncios: perfilUsuario?.notif_anuncios ?? true,
      notif_novedades: perfilUsuario?.notif_novedades ?? true,
      [campo]: nuevoValor,
    };

    setPerfilUsuario((prev) => (prev ? { ...prev, [campo]: nuevoValor } : prev));
    await actualizarPerfilUsuario(session.user.id, { [campo]: nuevoValor });
    await sincronizarPreferenciasPush(session.user.id, actualizado);
  };

  const handleCerrarSesionPublico = async () => {
    await supabase.auth.signOut();
    setPerfilUsuario(null);
    setTemaActivo('ribereno');
    if (vistaActiva === 'admin') {
      cambiarVista('en-vivo');
    }
  };

  const abrirMiCuenta = (tab = 'colores') => {
    setCuentaDrawerTab(tab);
    setCuentaDrawerOpen(true);
  };

  // Todos los anuncios vigentes ordenados (destacados primero) — alimentan el carrusel automático
  const anunciosVigentes = anunciosRaw.filter(
    (item) => !item.fecha_fin || new Date(item.fecha_fin).getTime() > ahoraMs
  );

  // Filtro por categoría y búsqueda para la vista dedicada de Cartelera
  const termino = busqueda.trim().toLowerCase();
  const anunciosFiltrados = anunciosVigentes.filter((item) => {
    const coincideCat =
      categoriaActiva === 'Todas' || item.categoria === categoriaActiva;
    if (!coincideCat) return false;
    if (!termino) return true;
    const texto = `${item.titulo || ''} ${item.subtitulo || ''} ${
      item.descripcion || ''
    } ${item.nombre_anunciante || ''} ${item.direccion || ''} ${
      item.categoria || ''
    }`.toLowerCase();
    return texto.includes(termino);
  });

  const userAvatar = session?.user?.user_metadata?.avatar_url;
  const userInitial = (
    perfilUsuario?.nombre ||
    session?.user?.user_metadata?.full_name ||
    session?.user?.email ||
    'U'
  )
    .charAt(0)
    .toUpperCase();
  const esAdmin = esUsuarioAdmin(session, perfilUsuario);
  const mostrarLoginCabina = vistaActiva === 'cabina-login' && !esAdmin;
  const mostrarBloqueoPreLanzamiento =
    Boolean(lanzamientoConfig?.bloqueado) &&
    !esAdmin &&
    vistaActiva !== 'admin' &&
    vistaActiva !== 'cabina-login';
  const esDashboardAdmin =
    (vistaActiva === 'admin' || vistaActiva === 'cabina-login') &&
    Boolean(session) &&
    esAdmin;
  const esHeroPantallaCompleta = vistaActiva === 'en-vivo' && !heroMinimizado;
  const mostrarMiniPlayer =
    !esDashboardAdmin &&
    !mostrarBloqueoPreLanzamiento &&
    !mostrarLoginCabina &&
    (!esHeroPantallaCompleta || pasoHeroScroll);

  if (mostrarLoginCabina) {
    return (
      <CabinaLoginView
        onLoginSuccess={() => cambiarVista('admin')}
        onVolver={() => cambiarVista('en-vivo')}
      />
    );
  }

  if (mostrarBloqueoPreLanzamiento) {
    return (
      <PreLanzamientoScreen
        config={lanzamientoConfig}
        onIrACabina={() => cambiarVista('cabina-login')}
      />
    );
  }

  return (
    <div className="bg-light-background text-light-on-surface font-body min-h-dvh flex flex-col">
      {/* Aviso superior visible solo para Admin cuando el modo Pre-Lanzamiento está activo */}
      {!esDashboardAdmin && esAdmin && lanzamientoConfig?.bloqueado && (
        <div className="w-full bg-amber-400 text-amber-950 px-4 py-2 text-center text-xs sm:text-sm font-label flex flex-wrap items-center justify-center gap-2 z-50">
          <span>
            🔒 Modo Pre-Lanzamiento ACTIVO (solo tú puedes ver la web).
          </span>
          <button
            type="button"
            onClick={() => cambiarVista('admin')}
            className="underline font-bold cursor-pointer hover:opacity-80"
          >
            Ir a Cabina para desactivarlo
          </button>
        </div>
      )}
      {/* Elemento de audio único para el stream Icecast2 */}
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={handleAudioPlaying}
        onPause={handleAudioPause}
        onError={handleAudioError}
      />

      {/* Cabecera / Hero Azul Real (pantalla completa 100dvh en EN VIVO, oculto en Dashboard Admin) */}
      {!esDashboardAdmin && (
      <section
        id="en-vivo"
        aria-labelledby="hero-show-title"
        className={`w-full bg-gradient-to-b from-hero-top via-light-primary to-light-primary text-light-on-primary ${
          esHeroPantallaCompleta ? 'min-h-dvh flex flex-col' : ''
        }`}
      >
        <div
          className={`safe-top max-w-7xl w-full mx-auto px-4 sm:px-page-margin ${
            esHeroPantallaCompleta
              ? 'flex-1 flex flex-col justify-between pb-6 safe-bottom gap-4 sm:gap-6'
              : 'pb-6 sm:pb-8 flex flex-col gap-6 sm:gap-gutter-xl'
          }`}
        >
          {/* Barra Superior de Navegación */}
          <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-gutter-md">
            <button
              type="button"
              onClick={() => cambiarVista('en-vivo')}
              className="flex items-center gap-2.5 cursor-pointer text-left min-w-0"
            >
              <img
                src="/pwa-192x192.png"
                alt="Logo Radioparlantes el Ribereño"
                className="w-10 h-10 shrink-0 rounded-full object-contain bg-white/10 p-0.5 shadow-sm"
              />
              <span className="font-mono text-mono-sm text-light-on-primary-container truncate">
                <span className="sm:hidden">EL RIBEREÑO</span>
                <span className="hidden sm:inline">
                  RADIOPARLANTES EL RIBEREÑO
                </span>
              </span>
            </button>

            {/* Selector Segmentado de 3 Vistas Independientes */}
            <nav
              aria-label="Navegación principal"
              className="order-last lg:order-none w-full lg:w-auto grid grid-cols-3 lg:inline-flex items-center p-1 rounded-full bg-light-primary-container border border-light-on-primary/20"
            >
              <button
                type="button"
                onClick={() => cambiarVista('en-vivo')}
                className={`text-center px-2 sm:px-gutter-md py-2 lg:py-1.5 rounded-full font-label text-[11px] sm:text-label-sm transition-colors cursor-pointer ${
                  vistaActiva === 'en-vivo'
                    ? 'bg-live-signal text-on-live-signal shadow-2xs'
                    : 'text-light-on-primary hover:bg-light-on-primary/10'
                }`}
              >
                EN VIVO
              </button>
              <button
                type="button"
                onClick={() => cambiarVista('cartelera')}
                className={`text-center px-2 sm:px-gutter-md py-2 lg:py-1.5 rounded-full font-label text-[11px] sm:text-label-sm transition-colors cursor-pointer ${
                  vistaActiva === 'cartelera'
                    ? 'bg-live-signal text-on-live-signal shadow-2xs'
                    : 'text-light-on-primary hover:bg-light-on-primary/10'
                }`}
              >
                CARTELERA ({anunciosVigentes.length})
              </button>
              <button
                type="button"
                onClick={() => cambiarVista('programacion')}
                className={`text-center px-2 sm:px-gutter-md py-2 lg:py-1.5 rounded-full font-label text-[11px] sm:text-label-sm transition-colors cursor-pointer ${
                  vistaActiva === 'programacion'
                    ? 'bg-live-signal text-on-live-signal shadow-2xs'
                    : 'text-light-on-primary hover:bg-light-on-primary/10'
                }`}
              >
                PROGRAMACIÓN
              </button>
            </nav>

            {/* Acciones derechas: Instalar App + Alertas Push + Anúnciate + Login Google / Admin */}
            <div className="flex items-center gap-1.5 sm:gap-gutter-sm shrink-0">
              {!pwaInstalada && (
                <button
                  type="button"
                  onClick={triggerInstall}
                  title="Instalar aplicación en este dispositivo"
                  aria-label="Instalar aplicación"
                  className="inline-flex items-center justify-center gap-gutter-xs min-h-10 min-w-10 px-3 py-2 rounded-full bg-live-signal border border-white/25 text-on-live-signal hover:opacity-95 active:scale-95 transition-all font-label text-label-sm shadow-xs cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '18px' }}
                    aria-hidden="true"
                  >
                    install_mobile
                  </span>
                  <span className="hidden md:inline">Instalar App</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (pushSuscrito || session) {
                    abrirMiCuenta('alertas');
                  } else {
                    handleActivarNotificaciones();
                  }
                }}
                disabled={pushLoading}
                title={
                  pushSuscrito
                    ? 'Configurar mis alertas Push'
                    : 'Activar alertas cuando transmitamos en vivo'
                }
                className={`inline-flex items-center justify-center gap-gutter-xs min-h-10 min-w-10 px-3 py-2 rounded-full border font-label text-label-sm active:scale-95 transition-all cursor-pointer ${
                  pushSuscrito
                    ? 'bg-light-primary-container border-light-on-primary/30 text-light-on-primary'
                    : 'bg-light-primary-container/70 border-light-on-primary/25 text-light-on-primary hover:bg-light-on-primary/15'
                }`}
              >
                {pushLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span
                    className="material-symbols-outlined"
                    style={{
                      fontSize: '18px',
                      fontVariationSettings: pushSuscrito
                        ? "'FILL' 1"
                        : "'FILL' 0",
                    }}
                    aria-hidden="true"
                  >
                    {pushSuscrito ? 'notifications_active' : 'notifications'}
                  </span>
                )}
                <span className="hidden xl:inline">
                  {pushSuscrito ? 'Alertas' : 'Alertas'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSaludoYapeOpen(true)}
                title="Enviar saludo de cumpleaños o perifoneo con Yape"
                className="inline-flex items-center justify-center gap-gutter-xs min-h-10 px-3 sm:px-3.5 py-2 rounded-full bg-[#742284] hover:bg-[#5c1a69] border border-white/20 text-white active:scale-95 transition-all font-label text-label-sm cursor-pointer shadow-xs"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: '16px' }}
                  aria-hidden="true"
                >
                  cake
                </span>
                <span className="hidden sm:inline">Saludo</span>
              </button>

              <button
                type="button"
                onClick={() => setAdModalOpen(true)}
                className="inline-flex items-center justify-center gap-gutter-xs min-h-10 px-3 sm:px-gutter-md py-2 rounded-full bg-light-surface-container-lowest text-light-secondary hover:bg-light-secondary-container active:scale-95 transition-all font-label text-label-sm cursor-pointer shadow-xs"
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: '16px' }}
                  aria-hidden="true"
                >
                  campaign
                </span>
                <span className="hidden sm:inline">Anúnciate</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (session) {
                    abrirMiCuenta('colores');
                  } else {
                    setAuthModalOpen(true);
                  }
                }}
                title={
                  session
                    ? 'Mi Cuenta, colores y notificaciones'
                    : 'Iniciar sesión o crear cuenta'
                }
                aria-label={session ? 'Mi Cuenta' : 'Iniciar sesión'}
                className="inline-flex items-center justify-center gap-1.5 min-h-10 min-w-10 rounded-full border px-3 py-1.5 font-label text-label-sm active:scale-95 transition-all cursor-pointer bg-light-primary-container/60 border-light-on-primary/25 text-light-on-primary hover:bg-light-on-primary/15"
              >
                {session ? (
                  userAvatar ? (
                    <img
                      src={userAvatar}
                      alt="Mi Cuenta"
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover border border-white/50"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">
                      {userInitial}
                    </span>
                  )
                ) : (
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '18px' }}
                    aria-hidden="true"
                  >
                    person
                  </span>
                )}
                <span className="hidden md:inline">
                  {session ? 'Mi Cuenta' : 'Ingresar'}
                </span>
              </button>
            </div>
          </div>

          {/* Franja rápida en celular para instalar la App sin esperar al navegador */}
          {!pwaInstalada && !ocultarBannerInstalar && (
            <div className="sm:hidden flex items-center justify-between gap-2.5 rounded-xl border border-white/25 bg-white/12 backdrop-blur-xs px-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/pwa-192x192.png"
                  alt="App El Ribereño"
                  className="w-8 h-8 rounded-lg object-contain bg-white/15 p-0.5 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-label text-xs text-white truncate">
                    Instala la App oficial
                  </p>
                  <p className="font-body text-[11px] text-light-on-primary-container truncate">
                    Acceso directo sin abrir el navegador
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={triggerInstall}
                  className="rounded-full bg-white px-3.5 py-1.5 font-label text-xs text-light-primary shadow-xs active:scale-95 transition-transform cursor-pointer"
                >
                  Instalar
                </button>
                <button
                  type="button"
                  onClick={() => setOcultarBannerInstalar(true)}
                  aria-label="Cerrar sugerencia de instalación"
                  className="p-1 text-white/75 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          )}

          {pushBanner && (
            <div className="flex items-center justify-between gap-gutter-md rounded-md bg-light-surface-container-lowest px-gutter-md py-3 text-light-on-surface shadow-sm">
              <div className="flex items-center gap-gutter-sm font-body text-body-md">
                <span
                  className="material-symbols-outlined text-light-primary"
                  style={{ fontSize: '20px' }}
                >
                  notifications_active
                </span>
                <span>{pushBanner.texto}</span>
              </div>
              <button
                type="button"
                onClick={() => setPushBanner(null)}
                className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                aria-label="Cerrar aviso"
              >
                ✕
              </button>
            </div>
          )}

          {/* Reproductor Principal con Disco de Vinilo (Pantalla completa centrada en celular y web) */}
          {vistaActiva === 'en-vivo' && (
            <>
              <div
                className={
                  esHeroPantallaCompleta
                    ? 'flex-1 flex items-center justify-center w-full py-2'
                    : 'w-full'
                }
              >
                <RadioHeroPlayer
                  isPlaying={isPlaying}
                  isLoading={isLoading}
                  volumePct={volumePct}
                  elapsedSeconds={elapsedSeconds}
                  errorMsg={errorMsg}
                  isLiveOnIcecast={isLiveOnIcecast}
                  listenersCount={liveInfo.listeners}
                  tituloPrograma={tituloProgramaMostrar}
                  horarioPrograma={bloqueActual.horario}
                  locutorPrograma={bloqueActual.locutor}
                  pushSuscrito={pushSuscrito}
                  minimizado={heroMinimizado}
                  onToggleMinimizado={(val) => setHeroMinimizado(val)}
                  onTogglePlay={togglePlayback}
                  onToggleMute={toggleMute}
                  onChangeVolume={changeVolumePct}
                  onActivarAlertas={handleActivarNotificaciones}
                  onIrACartelera={() => cambiarVista('cartelera')}
                />
              </div>

              {esHeroPantallaCompleta && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      document
                        .getElementById('vitrina-anuncios')
                        ?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 px-4 py-2 font-label text-xs text-white/95 backdrop-blur-xs transition-colors cursor-pointer"
                  >
                    <span>
                      Ver anuncios y programación
                      {anunciosVigentes.length > 0
                        ? ` (${anunciosVigentes.length})`
                        : ''}
                    </span>
                    <span
                      className="material-symbols-outlined animate-bounce"
                      style={{ fontSize: '18px' }}
                    >
                      keyboard_arrow_down
                    </span>
                  </button>
                </div>
              )}
            </>
          )}

          {/* Encabezado dedicado cuando el usuario entra a la vista aparte CARTELERA */}
          {vistaActiva === 'cartelera' && (
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pt-1">
              <div className="flex flex-col gap-1.5">
                <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-xs text-light-on-primary-container">
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '15px' }}
                  >
                    storefront
                  </span>
                  DIRECTORIO Y OFERTAS DEL DÍA
                </span>
                <h1
                  id="hero-show-title"
                  className="font-display text-2xl sm:text-display-lg text-white"
                >
                  Cartelera Comercial y Avisos
                </h1>
                <p className="font-body text-body-md sm:text-body-lg text-light-on-primary-container max-w-2xl">
                  Encuentra promociones por horas, negocios locales, cuñas
                  radiales y comunicados vigentes con contacto directo a
                  WhatsApp.
                </p>
              </div>

              {/* Buscador integrado en la cabecera de Cartelera */}
              <div className="relative w-full md:w-80 shrink-0">
                <Search className="w-4 h-4 text-light-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar oferta, local o servicio..."
                  className="w-full rounded-full bg-white pl-10 pr-4 py-2.5 font-body text-base sm:text-body-md text-light-on-surface placeholder:text-light-outline shadow-md focus:outline-none focus:ring-2 focus:ring-live-signal"
                />
              </div>
            </div>
          )}

          {/* Encabezado dedicado cuando el usuario entra a PROGRAMACIÓN */}
          {vistaActiva === 'programacion' && (
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pt-1">
              <div className="flex flex-col gap-1.5">
                <span className="self-start inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-mono text-xs text-light-on-primary-container">
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '15px' }}
                  >
                    schedule
                  </span>
                  PARRILLA OFICIAL DE CABINA
                </span>
                <h1
                  id="hero-show-title"
                  className="font-display text-2xl sm:text-display-lg text-white"
                >
                  Horarios y Perifoneo Local
                </h1>
                <p className="font-body text-body-md sm:text-body-lg text-light-on-primary-container max-w-2xl">
                  Revisa nuestros bloques musicales en directo y las secuencias
                  diarias de lectura de avisos comunitarios.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
      )}

      {/* Área Principal según la Vista Activa (Sin Redundancias) */}
      <main className="flex-1 w-full">
        <div
          className={
            esDashboardAdmin
              ? 'w-full'
              : 'max-w-7xl mx-auto px-4 sm:px-page-margin py-8 sm:py-10 flex flex-col gap-10'
          }
        >
          {/* VISTA ADMIN (carga diferida para optimizar bundle público) */}
          {(vistaActiva === 'admin' ||
            (vistaActiva === 'cabina-login' && esAdmin)) && (
            <Suspense
              fallback={
                <div className="flex min-h-[45vh] items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-light-primary" />
                </div>
              }
            >
              <AdminPanel
                session={session}
                esAdmin={esAdmin}
                checkingAuth={checkingAuth}
                programacion={programacion}
                onProgramacionChanged={(nuevosBloques) =>
                  setProgramacion(nuevosBloques)
                }
                onVolverPublico={() => cambiarVista('en-vivo')}
                onAnunciosChanged={cargarAnunciosPublicos}
                chatActivo={Boolean(chatConfig?.activo)}
                onChatConfigChanged={(cfg) => setChatConfig(cfg)}
                lanzamientoConfig={lanzamientoConfig}
                onLanzamientoChanged={(cfg) => setLanzamientoConfig(cfg)}
              />
            </Suspense>
          )}

          {/* VISTA 1: EN VIVO (Solo 1 sección de anuncios en Carrusel Automático + Horarios de hoy) */}
          {vistaActiva === 'en-vivo' && (
            <>
              <section
                id="vitrina-anuncios"
                aria-label="Anuncios en rotación"
                className="flex flex-col gap-4 scroll-mt-6"
              >
                {cargandoAnuncios ? (
                  <div className="flex flex-col items-center justify-center py-14 text-light-on-surface-variant">
                    <Loader2 className="h-8 w-8 animate-spin text-light-primary" />
                    <p className="mt-3 font-body text-body-md">
                      Cargando anuncios activos...
                    </p>
                  </div>
                ) : errorAnuncios ? (
                  <div className="rounded-md border border-light-error/30 bg-light-error-container p-gutter-lg text-center font-body text-body-md text-light-on-error-container">
                    {errorAnuncios}
                  </div>
                ) : anunciosVigentes.length > 0 ? (
                  <AnunciosCarousel
                    anuncios={anunciosVigentes}
                    ahoraMs={ahoraMs}
                    activeAudioId={activeCunaId}
                    onPlayCuna={(id) => {
                      setActiveCunaId(id);
                      stopStream();
                    }}
                    onOpenImage={(anuncio) => setLightboxAnuncio(anuncio)}
                    onSolicitarEspacio={() => setAdModalOpen(true)}
                    onVerCartelera={() => cambiarVista('cartelera')}
                  />
                ) : (
                  <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-8 text-center flex flex-col items-center gap-3">
                    <p className="font-title text-title-md text-light-on-surface">
                      Aún no hay anuncios publicados en este momento
                    </p>
                    <button
                      type="button"
                      onClick={() => setAdModalOpen(true)}
                      className="rounded-full bg-light-primary px-5 py-2 font-label text-label-sm text-white cursor-pointer"
                    >
                      Publicar el primer anuncio
                    </button>
                  </div>
                )}
              </section>

              {/* Resumen de Programación Dinámica */}
              <section
                aria-labelledby="schedule-home-heading"
                className="flex flex-col gap-5"
              >
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2
                      id="schedule-home-heading"
                      className="font-headline text-headline-md sm:text-headline-lg text-light-on-surface"
                    >
                      Perifoneo local y programación
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      Horarios actualizados de transmisión musical y avisos
                      comunitarios.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => cambiarVista('programacion')}
                    className="inline-flex items-center gap-1 font-label text-label-lg text-light-primary hover:underline cursor-pointer"
                  >
                    <span>Ver programación completa</span>
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: '17px' }}
                    >
                      arrow_forward
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
                  {programacion.slice(0, 3).map((bloque) => {
                    const activoAhora = estaBloqueEnEmision(bloque, ahoraMs);
                    const esPerifoneo =
                      bloque.modo_horario === 'frecuencia' ||
                      String(bloque.etiqueta || '')
                        .toLowerCase()
                        .includes('perifoneo');

                    return (
                      <article
                        key={bloque.id}
                        className={`h-full p-gutter-lg rounded-md bg-light-surface-container-lowest flex flex-col gap-gutter-xs transition-shadow ${
                          activoAhora
                            ? 'border-2 border-light-primary shadow-sm'
                            : 'border border-light-outline-variant/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span
                            className={`font-mono text-mono-sm tabular-nums ${
                              esPerifoneo
                                ? 'text-light-secondary font-bold'
                                : 'text-light-primary font-bold'
                            }`}
                          >
                            {obtenerTextoHorarioBloque(bloque)}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                              activoAhora
                                ? 'bg-live-signal text-on-live-signal'
                                : esPerifoneo
                                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                                  : 'bg-light-surface-variant text-light-primary'
                            }`}
                          >
                            {activoAhora
                              ? 'En emisión'
                              : bloque.etiqueta || 'Programa'}
                          </span>
                        </div>
                        <h3 className="font-title text-title-md text-light-on-surface mt-1">
                          {bloque.titulo}
                        </h3>
                        <span className="font-mono text-[11px] font-semibold text-light-on-surface-variant">
                          {formatearDiasBloque(bloque.dias)}
                        </span>
                        <p className="font-body text-body-md text-light-on-surface-variant">
                          {bloque.descripcion}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* VISTA 2: CARTELERA COMERCIAL (Vista aparte, limpia y sin repetir el carrusel arriba) */}
          {vistaActiva === 'cartelera' && (
            <section aria-label="Catálogo completo de anuncios" className="flex flex-col gap-7">
              {/* Barra de Filtros por Categoría */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-light-outline-variant/70 bg-light-surface-container-lowest p-4 shadow-2xs">
                <div
                  className="no-scrollbar -mx-2 px-2 sm:mx-0 sm:px-0 w-full lg:w-auto flex items-center gap-2 overflow-x-auto sm:flex-wrap"
                  role="group"
                  aria-label="Filtrar cartelera por categoría"
                >
                  {CATEGORIAS_FILTRO.map((cat) => {
                    const activa = categoriaActiva === cat;
                    const icono =
                      cat === 'Todas'
                        ? 'grid_view'
                        : ICONO_CATEGORIA[cat] || 'label';
                    const conteo =
                      cat === 'Todas'
                        ? anunciosVigentes.length
                        : anunciosVigentes.filter((a) => a.categoria === cat)
                            .length;

                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoriaActiva(cat)}
                        className={`shrink-0 min-h-9 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label text-label-sm active:scale-95 transition-all cursor-pointer ${
                          activa
                            ? 'bg-light-primary text-light-on-primary shadow-xs'
                            : 'bg-light-surface text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: '15px' }}
                          aria-hidden="true"
                        >
                          {icono}
                        </span>
                        <span>{cat}</span>
                        <span
                          className={`rounded-full px-1.5 font-mono text-[11px] ${
                            activa
                              ? 'bg-white/20 text-white'
                              : 'bg-light-surface-variant text-light-primary'
                          }`}
                        >
                          {conteo}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setAdModalOpen(true)}
                  className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-light-secondary px-4 py-2 font-label text-label-sm text-white hover:bg-light-error transition-colors cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '16px' }}
                  >
                    add_business
                  </span>
                  Publicar anuncio
                </button>
              </div>

              {/* Grilla Limpia de Tarjetas */}
              {cargandoAnuncios ? (
                <div className="flex flex-col items-center justify-center py-16 text-light-on-surface-variant">
                  <Loader2 className="h-8 w-8 animate-spin text-light-primary" />
                  <p className="mt-3 font-body text-body-md">
                    Cargando cartelera...
                  </p>
                </div>
              ) : anunciosFiltrados.length === 0 ? (
                <div className="rounded-lg border border-light-outline-variant/80 bg-light-surface-container-lowest p-12 text-center flex flex-col items-center gap-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-light-surface-variant text-light-primary">
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: '24px' }}
                    >
                      campaign
                    </span>
                  </span>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    No encontramos anuncios en &ldquo;{categoriaActiva}&rdquo;
                    {termino ? ` para "${busqueda}"` : ''}
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant max-w-md">
                    Prueba eligiendo otra categoría o publica tu promoción por
                    horas o por días.
                  </p>
                  {categoriaActiva !== 'Todas' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategoriaActiva('Todas');
                        setBusqueda('');
                      }}
                      className="rounded-full bg-light-primary px-5 py-2 font-label text-label-sm text-white cursor-pointer"
                    >
                      Ver todas las categorías
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
                  {anunciosFiltrados.map((anuncio) => (
                    <AnuncioCard
                      key={anuncio.id}
                      anuncio={anuncio}
                      ahoraMs={ahoraMs}
                      activeAudioId={activeCunaId}
                      onPlayCuna={(id) => {
                        setActiveCunaId(id);
                        stopStream();
                      }}
                      onOpenImage={(item) => setLightboxAnuncio(item)}
                    />
                  ))}
                </div>
              )}

              {/* Banner Comercial Inferior */}
              <aside className="rounded-lg bg-gradient-to-r from-[#002682] via-light-primary to-light-primary-container text-light-on-primary p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-5">
                <div className="flex items-start gap-4">
                  <span className="inline-flex shrink-0 items-center justify-center w-12 h-12 rounded-full bg-live-signal text-on-live-signal shadow-sm">
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: '24px' }}
                      aria-hidden="true"
                    >
                      campaign
                    </span>
                  </span>
                  <div>
                    <span className="font-mono text-mono-sm uppercase tracking-wider text-light-inverse-primary">
                      PAUTA POR HORAS O POR DÍAS
                    </span>
                    <h3 className="font-display text-headline-md sm:text-headline-lg text-white mt-0.5">
                      Impulsa tu negocio en nuestra Radio y Cartelera
                    </h3>
                    <p className="font-body text-body-md text-light-on-primary-container mt-1 max-w-2xl">
                      Publicamos tu afiche, grabamos tu cuña de perifoneo y
                      conectamos clientes directo a tu WhatsApp.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAdModalOpen(true)}
                  className="shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-light-surface-container-lowest text-light-secondary hover:bg-light-secondary-container active:scale-95 transition-all font-label text-label-lg shadow-sm cursor-pointer"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: '18px' }}
                  >
                    rocket_launch
                  </span>
                  <span>Solicitar espacio</span>
                </button>
              </aside>
            </section>
          )}

          {/* VISTA 3: PROGRAMACIÓN COMPLETA (Alimentada dinámicamente desde el Panel Admin) */}
          {vistaActiva === 'programacion' && (
            <section aria-label="Parrilla completa de programación" className="flex flex-col gap-6">
              {/* Tarjeta destacada del programa actual */}
              <div className="rounded-lg border-2 border-light-primary/30 bg-light-surface-container-lowest p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={togglePlayback}
                    className="shrink-0 inline-flex h-14 w-14 items-center justify-center rounded-full bg-light-primary text-white hover:bg-light-primary-container active:scale-95 transition-all shadow-md cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{
                        fontSize: '28px',
                        fontVariationSettings: "'FILL' 1",
                      }}
                    >
                      {isPlaying ? 'stop' : 'play_arrow'}
                    </span>
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-live-signal px-2.5 py-0.5 font-label text-xs text-white">
                        PROGRAMA DESTACADO AHORA
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary font-bold">
                        {bloqueActual.diasTexto} · {bloqueActual.horario}
                      </span>
                    </div>
                    <h2 className="font-display text-headline-md sm:text-headline-lg text-light-on-surface mt-1">
                      {tituloProgramaMostrar}
                    </h2>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {bloqueActual.subtitulo}
                    </p>
                  </div>
                </div>

                {!pushSuscrito && (
                  <button
                    type="button"
                    onClick={handleActivarNotificaciones}
                    disabled={pushLoading}
                    className="shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-light-surface-variant px-5 py-2.5 font-label text-label-sm text-light-primary hover:opacity-90 cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: '18px' }}
                    >
                      notifications_active
                    </span>
                    <span>Activar alertas de perifoneo</span>
                  </button>
                )}
              </div>

              {/* Lista completa de bloques configurados por el Admin */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                {programacion.map((bloque) => {
                  const activoAhora = estaBloqueEnEmision(bloque, ahoraMs);
                  const esPerifoneo =
                    bloque.modo_horario === 'frecuencia' ||
                    String(bloque.etiqueta || '')
                      .toLowerCase()
                      .includes('perifoneo');

                  return (
                    <article
                      key={bloque.id}
                      className={`p-6 rounded-md bg-light-surface-container-lowest flex flex-col justify-between gap-3 transition-shadow ${
                        activoAhora
                          ? 'border-2 border-light-primary shadow-sm'
                          : 'border border-light-outline-variant/80'
                      }`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`font-mono text-mono-md tabular-nums ${
                              esPerifoneo
                                ? 'text-light-secondary'
                                : 'text-light-primary'
                            }`}
                          >
                            {obtenerTextoHorarioBloque(bloque)}
                          </span>
                          <span
                            className={`px-3 py-0.5 rounded-full font-label text-label-sm ${
                              activoAhora
                                ? 'bg-live-signal text-on-live-signal'
                                : esPerifoneo
                                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                                  : 'bg-light-surface-variant text-light-primary'
                            }`}
                          >
                            {activoAhora
                              ? 'En emisión ahora'
                              : bloque.etiqueta || 'Programado'}
                          </span>
                        </div>

                        <h3 className="font-display text-headline-md text-light-on-surface">
                          {bloque.titulo}
                        </h3>
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-light-primary">
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: '14px' }}
                          >
                            calendar_month
                          </span>
                          {formatearDiasBloque(bloque.dias)}
                        </span>
                        <p className="font-body text-body-md text-light-on-surface-variant leading-relaxed">
                          {bloque.descripcion}
                        </p>
                      </div>

                      {bloque.locutor && (
                        <div className="pt-3 border-t border-light-outline-variant/50 flex items-center gap-1.5 font-mono text-mono-sm text-light-on-surface-variant">
                          <span
                            className="material-symbols-outlined text-light-primary"
                            style={{ fontSize: '16px' }}
                          >
                            mic
                          </span>
                          <span>Conducción: {bloque.locutor}</span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Mini-Reproductor Inferior Persistente (oculto en Admin y mientras el Hero full-screen está en portada) */}
      {mostrarMiniPlayer && (
        <LivePlayerBar
          isPlaying={isPlaying}
          isLoading={isLoading}
          volumePct={volumePct}
          errorMsg={errorMsg}
          togglePlayback={togglePlayback}
          changeVolumePct={changeVolumePct}
          toggleMute={toggleMute}
          programTitle={tituloProgramaMostrar}
          isLiveOnIcecast={isLiveOnIcecast}
          studioCoverUrl="/pwa-192x192.png"
        />
      )}

      {/* Visor de Afiche a Pantalla Completa */}
      {lightboxAnuncio && (
        <Suspense fallback={null}>
          <ImagenLightboxModal
            anuncio={lightboxAnuncio}
            onClose={() => setLightboxAnuncio(null)}
          />
        </Suspense>
      )}

      {/* Modal Comercial "Anúnciate" */}
      {adModalOpen && (
        <Suspense fallback={null}>
          <AnunciateModal
            open={adModalOpen}
            onClose={() => setAdModalOpen(false)}
          />
        </Suspense>
      )}

      {/* Modal Guía de Instalación PWA (iOS / navegadores alternativos) */}
      {installModalOpen && (
        <Suspense fallback={null}>
          <InstallPwaModal
            open={installModalOpen}
            isIOS={isIOS}
            onClose={closeInstallModal}
          />
        </Suspense>
      )}

      {/* Modal Login / Registro de Usuario (Google + Correo) */}
      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            open={authModalOpen}
            onClose={() => setAuthModalOpen(false)}
          />
        </Suspense>
      )}

      {/* Panel Mi Cuenta (Colores, Notificaciones personalizadas, Saludos) */}
      {cuentaDrawerOpen && (
        <Suspense fallback={null}>
          <MiCuentaDrawer
            open={cuentaDrawerOpen}
            onClose={() => setCuentaDrawerOpen(false)}
            session={session}
            perfil={perfilUsuario}
            esAdmin={esAdmin}
            temaActivo={temaActivo}
            onCambiarTema={handleCambiarTema}
            pushSuscrito={pushSuscrito}
            pushLoading={pushLoading}
            onActivarPush={handleActivarNotificaciones}
            onCambiarPreferenciaPush={handleCambiarPreferenciaPush}
            onAbrirSaludoYape={() => setSaludoYapeOpen(true)}
            onAbrirLogin={() => setAuthModalOpen(true)}
            onIrAdmin={() => cambiarVista('admin')}
            onCerrarSesion={handleCerrarSesionPublico}
            tabInicial={cuentaDrawerTab}
          />
        </Suspense>
      )}

      {/* Modal Saludos y Perifoneos con Yape + Cámara */}
      {saludoYapeOpen && (
        <Suspense fallback={null}>
          <SaludoYapeModal
            open={saludoYapeOpen}
            onClose={() => setSaludoYapeOpen(false)}
            session={session}
            perfil={perfilUsuario}
          />
        </Suspense>
      )}

      {/* Chat en Vivo estilo YouTube Live (solo visible cuando el Admin lo activa) */}
      {!esDashboardAdmin && chatConfig?.activo && (
        <Suspense fallback={null}>
          <ChatEnVivoWidget
            chatConfig={chatConfig}
            onConfigUpdate={(cfg) => setChatConfig(cfg)}
            session={session}
            perfil={perfilUsuario}
            esAdmin={esAdmin}
            onAbrirLogin={() => setAuthModalOpen(true)}
            abiertoExterno={chatAbierto}
            onCambiarAbierto={setChatAbierto}
            hayMiniPlayerVisible={mostrarMiniPlayer}
          />
        </Suspense>
      )}
    </div>
  );
}
