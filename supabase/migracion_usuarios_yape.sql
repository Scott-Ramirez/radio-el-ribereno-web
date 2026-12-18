-- =====================================================================
-- MIGRACIÓN: Usuarios, Roles, Colores, Notificaciones Granulares y Yape
-- Proyecto: Radioparlantes el Ribereño
-- Ejecutar en Supabase -> SQL Editor
-- =====================================================================

-- 1. Tabla de perfiles de usuario (rol admin/usuario, tema de color y preferencias de alerta)
CREATE TABLE IF NOT EXISTS public.perfiles_usuario (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  nombre text,
  rol text NOT NULL DEFAULT 'usuario' CHECK (rol IN ('admin', 'usuario')),
  tema_color text NOT NULL DEFAULT 'ribereno',
  notif_en_vivo boolean NOT NULL DEFAULT true,
  notif_anuncios boolean NOT NULL DEFAULT true,
  notif_novedades boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.perfiles_usuario ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuario lee su propio perfil" ON public.perfiles_usuario;
CREATE POLICY "Usuario lee su propio perfil"
  ON public.perfiles_usuario FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Usuario crea su propio perfil" ON public.perfiles_usuario;
CREATE POLICY "Usuario crea su propio perfil"
  ON public.perfiles_usuario FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND rol = 'usuario');

DROP POLICY IF EXISTS "Usuario actualiza sus preferencias" ON public.perfiles_usuario;
CREATE POLICY "Usuario actualiza sus preferencias"
  ON public.perfiles_usuario FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

GRANT SELECT, INSERT, UPDATE ON public.perfiles_usuario TO authenticated;

-- Marcar al dueño como administrador
INSERT INTO public.perfiles_usuario (id, email, nombre, rol)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', 'Administrador'), 'admin'
FROM auth.users
WHERE lower(email) = 'anthonyscottramirez@gmail.com'
ON CONFLICT (id) DO UPDATE SET rol = 'admin';


-- 2. Ampliar `suscripciones_push` con preferencias granulares (invitados solo reciben `notif_en_vivo`)
ALTER TABLE public.suscripciones_push
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS notif_en_vivo boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notif_anuncios boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS notif_novedades boolean NOT NULL DEFAULT false;

DROP POLICY IF EXISTS "Usuarios autenticados actualizan sus preferencias push" ON public.suscripciones_push;
CREATE POLICY "Usuarios autenticados actualizan sus preferencias push"
  ON public.suscripciones_push FOR UPDATE
  TO authenticated
  USING (user_id IS NULL OR user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

GRANT UPDATE ON public.suscripciones_push TO authenticated;


-- 3. Tabla de Saludos / Perifoneos con Yape
CREATE TABLE IF NOT EXISTS public.saludos_yape (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  motivo text NOT NULL DEFAULT 'Cumpleaños',
  de_parte text NOT NULL,
  para_quien text NOT NULL,
  mensaje text NOT NULL,
  monto text,
  comprobante_url text,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'leido')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.saludos_yape ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Cualquiera puede registrar un saludo yape" ON public.saludos_yape;
CREATE POLICY "Cualquiera puede registrar un saludo yape"
  ON public.saludos_yape FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Solo admin gestiona saludos yape" ON public.saludos_yape;
CREATE POLICY "Solo admin gestiona saludos yape"
  ON public.saludos_yape FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.perfiles_usuario p
      WHERE p.id = auth.uid() AND p.rol = 'admin'
    )
  );

GRANT INSERT ON public.saludos_yape TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.saludos_yape TO authenticated;


-- 4. Permitir subir fotos de comprobantes Yape a la carpeta `yapes/` del bucket `media-anuncios`
DROP POLICY IF EXISTS "Subida publica de comprobantes yape" ON storage.objects;
CREATE POLICY "Subida publica de comprobantes yape"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    bucket_id = 'media-anuncios'
    AND (storage.foldername(name))[1] = 'yapes'
  );


-- 5. Chat en Vivo estilo YouTube Live (activable solo por Admin)
CREATE TABLE IF NOT EXISTS public.chat_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  activo boolean NOT NULL DEFAULT false,
  titulo text NOT NULL DEFAULT 'Chat en Vivo · Cabina',
  mensaje_fijado text NOT NULL DEFAULT '¡Bienvenidos! Deja tu saludo o pedido musical en vivo.',
  solo_logueados boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.chat_config (id, activo)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.chat_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica config chat" ON public.chat_config;
CREATE POLICY "Lectura publica config chat"
  ON public.chat_config FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Solo admin edita config chat" ON public.chat_config;
CREATE POLICY "Solo admin edita config chat"
  ON public.chat_config FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.perfiles_usuario p
      WHERE p.id = auth.uid() AND p.rol = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.perfiles_usuario p
      WHERE p.id = auth.uid() AND p.rol = 'admin'
    )
  );

GRANT SELECT ON public.chat_config TO anon, authenticated;
GRANT INSERT, UPDATE ON public.chat_config TO authenticated;

CREATE TABLE IF NOT EXISTS public.chat_mensajes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  autor_nombre text NOT NULL,
  autor_avatar text,
  es_admin boolean NOT NULL DEFAULT false,
  mensaje text NOT NULL CHECK (char_length(mensaje) > 0 AND char_length(mensaje) <= 400),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.chat_mensajes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica mensajes chat" ON public.chat_mensajes;
CREATE POLICY "Lectura publica mensajes chat"
  ON public.chat_mensajes FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Enviar mensaje cuando chat activo" ON public.chat_mensajes;
CREATE POLICY "Enviar mensaje cuando chat activo"
  ON public.chat_mensajes FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.chat_config c
      WHERE c.id = 1
        AND c.activo = true
        AND (c.solo_logueados = false OR auth.uid() IS NOT NULL)
    )
    OR EXISTS (
      SELECT 1 FROM public.perfiles_usuario p
      WHERE p.id = auth.uid() AND p.rol = 'admin'
    )
  );

DROP POLICY IF EXISTS "Solo admin elimina mensajes chat" ON public.chat_mensajes;
CREATE POLICY "Solo admin elimina mensajes chat"
  ON public.chat_mensajes FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.perfiles_usuario p
      WHERE p.id = auth.uid() AND p.rol = 'admin'
    )
  );

GRANT SELECT, INSERT ON public.chat_mensajes TO anon, authenticated;
GRANT DELETE ON public.chat_mensajes TO authenticated;

-- Habilitar Supabase Realtime para mensajes y estado del chat al instante
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'chat_config'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_config;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'chat_mensajes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_mensajes;
  END IF;
END $$;

-- 6. Tabla de Tarifas y Precios (Saludos, Anuncios, Perifoneos: días y veces al día)
CREATE TABLE IF NOT EXISTS public.tarifas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo text NOT NULL DEFAULT 'anuncio' CHECK (tipo IN ('saludo', 'anuncio', 'perifoneo')),
  nombre text NOT NULL,
  descripcion text,
  precio numeric(10,2) NOT NULL DEFAULT 0,
  dias integer NOT NULL DEFAULT 1 CHECK (dias >= 1),
  veces_al_dia integer NOT NULL DEFAULT 1 CHECK (veces_al_dia >= 1),
  destacado boolean NOT NULL DEFAULT false,
  activo boolean NOT NULL DEFAULT true,
  orden integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tarifas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura publica de tarifas activas" ON public.tarifas;
CREATE POLICY "Lectura publica de tarifas activas"
  ON public.tarifas FOR SELECT
  TO anon, authenticated
  USING (
    activo = true
    OR EXISTS (
      SELECT 1 FROM public.perfiles_usuario p
      WHERE p.id = auth.uid() AND p.rol = 'admin'
    )
  );

DROP POLICY IF EXISTS "Solo admin gestiona tarifas" ON public.tarifas;
CREATE POLICY "Solo admin gestiona tarifas"
  ON public.tarifas FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.perfiles_usuario p
      WHERE p.id = auth.uid() AND p.rol = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.perfiles_usuario p
      WHERE p.id = auth.uid() AND p.rol = 'admin'
    )
  );

GRANT SELECT ON public.tarifas TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tarifas TO authenticated;

-- Tarifas iniciales de ejemplo (solo se insertan si la tabla está vacía)
INSERT INTO public.tarifas (tipo, nombre, descripcion, precio, dias, veces_al_dia, destacado, orden)
SELECT * FROM (
  VALUES
    ('saludo', 'Saludo de Cumpleaños', 'Lectura al aire con canción dedicada', 5.00, 1, 2, false, 1),
    ('perifoneo', 'Perifoneo Diario', 'Aviso comunitario o comercial por altoparlante', 15.00, 1, 4, false, 2),
    ('anuncio', 'Plan Semanal Comercial', 'Banner en web + cuña radial todos los días', 40.00, 7, 4, true, 3),
    ('anuncio', 'Plan Mensual Patrocinador', 'Anuncio destacado en portada + cuña diaria', 120.00, 30, 6, true, 4)
) AS v(tipo, nombre, descripcion, precio, dias, veces_al_dia, destacado, orden)
WHERE NOT EXISTS (SELECT 1 FROM public.tarifas LIMIT 1);

-- Recargar caché de PostgREST
NOTIFY pgrst, 'reload schema';
