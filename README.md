# Radioparlantes el Ribereño — PWA de Radio en Vivo, Perifoneo y Cartelera Comercial

Aplicación Web Progresiva (PWA) para **Radioparlantes el Ribereño**, diseñada para transmitir perifoneo y música local en tiempo real, enviar alertas Web Push a los vecinos y gestionar una cartelera comercial de anuncios por horas o por días.

## Stack Tecnológico
- **Frontend:** React 19 + Vite 8 + Tailwind CSS v4
- **PWA & Notificaciones:** `vite-plugin-pwa` (`injectManifest`), Workbox Precaching, Web Push API (VAPID) y `Media Session API` (controles en pantalla de bloqueo móvil)
- **Backend & Auth:** Supabase (PostgreSQL con RLS, Supabase Auth con Google OAuth / Email, Storage bucket `media-anuncios` y Edge Function `notificar-vivo`)
- **Streaming de Audio:** Icecast2 + BUTT expuesto por HTTPS vía Cloudflare Tunnel

## Variables de Entorno (Vercel / Local)

Copia `.env.example` a `.env` en desarrollo local, o registra estas variables en **Vercel → Project Settings → Environment Variables**:

| Variable | Descripción |
| --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto en Supabase |
| `VITE_SUPABASE_ANON_KEY` | Clave pública (`anon` / `publishable`) de Supabase |
| `VITE_STREAM_URL` | URL pública del stream de audio Icecast2 (`/envivo`) |
| `VITE_ICECAST_STATUS_URL` | Endpoint JSON de estado de Icecast2 (`/status-json.xsl`) |
| `VITE_VAPID_PUBLIC_KEY` | Clave pública VAPID para suscripciones Web Push |
| `VITE_STATION_WHATSAPP` | *(Opcional)* WhatsApp de cabina (ej. `51987654321`) para solicitudes comerciales |

## Desarrollo Local

```bash
npm install
npm run dev
```

- **Vista Pública:** `http://localhost:5173`
- **Cartelera Comercial:** `http://localhost:5173/#cartelera`
- **Horarios y Programación:** `http://localhost:5173/#programacion`
- **Cabina de Administración:** `http://localhost:5173/#admin`

## Despliegue en Vercel
1. Importa el repositorio `Scott-Ramirez/radio-el-ribereno-web` en Vercel (detectará automáticamente Vite gracias a `vercel.json`).
2. Configura las variables de entorno en el panel de Vercel y despliega.
3. En **Supabase → Authentication → URL Configuration**, añade tu dominio de producción de Vercel (ej. `https://tu-dominio.vercel.app`) en **Site URL** y **Redirect URLs** para que el inicio de sesión con Google redirija correctamente en producción.
