# Horario — Sistema de reserva de turnos (versión completa segura)

> Esta entrega incluye endurecimiento de seguridad, reservas sin superposición,
> reutilización de horarios cancelados, gestión pública mediante enlace privado,
> emails transaccionales y administración de servicios. Compilación verificada
> con Next.js 16.3.0.

Sistema de reserva de turnos online construido con **Next.js 14 (App Router)**,
**Supabase** (autenticación + base de datos con Row Level Security) y
**Tailwind CSS**, con una estética *dark premium* (fondo casi negro, acentos
dorados, tipografía serif Playfair Display + Inter, y un motivo visual de
"ticket/boarding pass" en la reserva y en el listado de turnos).

## Funcionalidades

- **Autenticación** con email y contraseña (registro, login, logout) usando
  Supabase Auth y cookies de sesión vía `@supabase/ssr`.
- **Calendario interactivo** construido a mano (sin librerías externas) para
  elegir fecha, con días pasados y cerrados deshabilitados según la
  disponibilidad configurada.
- **Selector de horarios** que consulta la base de datos en tiempo real para
  ocultar/tachar los horarios ya ocupados.
- **Reservas** guardadas en Supabase con protección contra doble reserva
  (constraint `unique` en fecha + hora) y Row Level Security para que cada
  usuario solo pueda ver y cancelar sus propios turnos.
- **Panel "Mis turnos"** (`/dashboard`, protegido por middleware) para ver
  próximos turnos y cancelarlos.
- **Panel de administración** (`/admin`, solo para usuarios con rol `admin`):
  - Editor del **horario semanal** (día por día: abierto/cerrado, hora de
    inicio, hora de fin y duración de los turnos).
  - Gestión de **fechas especiales**: feriados (día cerrado) o aperturas con
    horario distinto al habitual, con una nota opcional.
  - Listado de **todos los próximos turnos** reservados por cualquier
    usuario, con opción de cancelarlos.
- Varios **servicios** configurables (nombre, duración, precio) que se cargan
  desde la base de datos.

## 1. Crear el proyecto en Supabase

1. Andá a [supabase.com](https://supabase.com) y creá un proyecto nuevo.
2. En **SQL Editor**, pegá y ejecutá todo el contenido de `supabase/schema.sql`.
   Esto crea las tablas `profiles`, `services` y `bookings`, sus políticas de
   RLS, el trigger que crea un perfil automáticamente al registrarse, y carga
   3 servicios de ejemplo.
3. A continuación ejecutá `supabase/migrations/20260811_production_hardening.sql`.
   Esta migración es obligatoria: cierra el acceso público a datos personales y
   agrega las restricciones que impiden turnos superpuestos.
3. En **Project Settings → API**, copiá la `Project URL` y la `anon public key`.

## 2. Configurar el proyecto local

```bash
cp .env.local.example .env.local
```

Completá `.env.local` con los valores de tu proyecto Supabase:

```
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
RESEND_API_KEY=
EMAIL_FROM=Turnos <turnos@tu-dominio.com>
```

`SUPABASE_SERVICE_ROLE_KEY` es exclusivamente del servidor: nunca debe llevar
el prefijo `NEXT_PUBLIC_` ni compartirse. Para activar emails, configurá Resend,
verificá el dominio y completá `RESEND_API_KEY` y `EMAIL_FROM`. Si se dejan
vacíos, la aplicación funciona normalmente pero omite el envío de emails.

## Flujo de cliente

- Cada reserva pública queda pendiente y recibe un token privado e impredecible.
- El email incluye `/reserva/[token]`, desde donde el cliente puede reprogramar
  o cancelar sin crear una cuenta.
- Confirmaciones y cancelaciones realizadas por el administrador generan una
  notificación, si Resend está configurado.
- La disponibilidad pública se consulta mediante una vista que solamente
  expone fecha y horas ocupadas, nunca nombres, emails, teléfonos o notas.

## 3. Instalar y correr

```bash
npm install
npm run dev
```

Abrí [http://localhost:3000](http://localhost:3000).

## Convertir un usuario en administrador

1. Registrate normalmente desde `/signup` con el email que va a administrar
   el negocio.
2. En el **SQL Editor** de Supabase, corré (reemplazando el email):

   ```sql
   update public.profiles set role = 'admin' where email = 'vos@email.com';
   ```

3. Cerrá sesión y volvé a entrar. Vas a ver el link **Admin** en la barra de
   navegación, que lleva a `/admin`.

## Configurar días y horarios desde el panel de admin

Ya no hace falta tocar código para cambiar el horario de atención. Entrando
a `/admin` con un usuario admin podés:

- Activar/desactivar cada día de la semana y definir su horario de apertura,
  cierre y la duración de cada turno (15/30/45/60 min).
- Agregar **fechas especiales**: marcar un día puntual como cerrado (por
  ejemplo un feriado) o darle un horario distinto al habitual, con una nota
  opcional visible solo para vos.
- Ver todos los próximos turnos reservados y cancelarlos si hace falta.

Estos cambios se guardan en las tablas `availability_rules` y
`availability_exceptions` y se reflejan al instante en el calendario que ven
las personas que reservan.

## Editar los servicios

Los servicios se guardan en la tabla `services`. Podés editarlos desde el
**Table Editor** de Supabase o con SQL:

```sql
insert into public.services (name, description, duration_minutes, price)
values ('Nuevo servicio', 'Descripción', 45, 8000);
```

## Estructura del proyecto

```
app/
  page.tsx              -> Landing + widget de reserva
  login/page.tsx         -> Inicio de sesión
  signup/page.tsx        -> Registro
  dashboard/page.tsx      -> Panel de turnos del usuario (protegido)
  admin/page.tsx          -> Panel de administración (protegido, solo rol admin)
  layout.tsx              -> Layout raíz, fuentes y Navbar
  globals.css             -> Tema dark premium
components/
  Navbar.tsx              -> Muestra el link "Admin" según el rol del usuario
  Calendar.tsx            -> Calendario interactivo (usa disponibilidad dinámica)
  TimeSlots.tsx           -> Horarios disponibles (consulta Supabase)
  BookingWidget.tsx       -> Orquesta servicio + calendario + horarios
  BookingsList.tsx        -> Listado "Mis turnos" con cancelación
  admin/ScheduleEditor.tsx     -> Editor del horario semanal
  admin/ExceptionsManager.tsx  -> Feriados y horarios especiales
  admin/AdminBookingsList.tsx  -> Todos los turnos próximos (con cancelación)
lib/
  supabase/client.ts      -> Cliente de navegador
  supabase/server.ts      -> Cliente de Server Components
  supabase/middleware.ts  -> Refresco de sesión + protección de rutas
  constants.ts            -> Nombres de meses/días para el calendario
  types.ts
middleware.ts
supabase/schema.sql       -> Esquema completo + RLS + disponibilidad + datos de ejemplo
```

## Notas de seguridad

Todas las reglas de acceso están implementadas con **Row Level Security** en
Postgres, no solo en el frontend: un usuario únicamente puede insertar,
leer o cancelar sus propios turnos aunque manipule las llamadas desde el
navegador.

## Despliegue

Funciona directamente en [Vercel](https://vercel.com): importá el repo,
agregá las mismas variables de entorno (`NEXT_PUBLIC_SUPABASE_URL` y
`NEXT_PUBLIC_SUPABASE_ANON_KEY`) en la configuración del proyecto y desplegá.

---

## v3 — Página pública de reservas + Dashboard de profesional

### Página pública `/reservar`

Flujo de 3 pasos sin necesidad de crear cuenta:

1. **Elegí el servicio** — cards con nombre, descripción, duración y precio.
2. **Elegí fecha y hora** — calendario interactivo (respeta disponibilidad real) + selector de horarios disponibles.
3. **Completá tus datos** — nombre, email, teléfono (opcional) y comentarios. Al confirmar, el turno queda como **pendiente** hasta que el profesional lo confirme.

La pantalla de éxito muestra el detalle del turno y un código de referencia.

### Dashboard `/admin` (rediseñado)

5 secciones en tabs:

| Tab | Contenido |
|-----|-----------|
| **Hoy** | Lista del día con acciones de Confirmar / Cancelar por turno. Badge rojo en el tab si hay pendientes. |
| **Semana** | Grilla 7 columnas (Lun–Dom). Click en cualquier turno abre un panel de detalle con acciones. Navegación de semanas. |
| **Mes** | KPIs: total, confirmados, pendientes, cancelados, tasa de conversión, facturación estimada, servicio más pedido. Gráfico de barras por día de la semana. |
| **Turnos** | Tabla completa con filtros (todos / pendientes / confirmados / cancelados) + buscador por nombre, email, servicio o fecha. Acciones inline. |
| **Configuración** | Editor de horario semanal y gestión de fechas especiales (existentes de v2). |

### Flujo de estados de un turno

```
[cliente reserva] → pending → [admin confirma] → confirmed
                            → [admin cancela]  → cancelled
```

## Desarrollo, tests y seeds (rápido)

Estas instrucciones cubren cómo ejecutar la app localmente, correr la suite de
tests y aplicar las seeds en una base de datos remota de forma segura.

- Instalar dependencias:

```bash
npm install
```

- Ejecutar en desarrollo:

```bash
npm run dev
```

- Compilar para producción (verifica TypeScript y Next.js build):

```bash
npm run build
```

- Ejecutar tests unitarios:

```bash
npm test
```

Si querés ejecutar un test concreto con Jest:

```bash
npx jest __tests__/PublicBookingFlow.test.tsx
```

### Seeds — aplicar datos iniciales en una base remota

Se incluyen seeds en `supabase/seeds/seed_all.sql` que insertan servicios,
reglas de disponibilidad, perfiles y reservas de ejemplo. Hay dos formas de
ejecutarlas:

1) Usando `psql` (requiere que tengas `psql` y `DATABASE_URL`):

```bash
# Bash / WSL / macOS
export DATABASE_URL="postgres://user:pass@host:5432/dbname"
npm run db:seed

# PowerShell
$env:DATABASE_URL = "postgres://user:pass@host:5432/dbname"
npm run db:seed
```

2) Usando el seeder Node incluido (no requiere `psql`, usa `pg`):

```bash
# Bash
export DATABASE_URL="postgres://user:pass@host:5432/dbname"
export SEED_CONFIRM=true
npm run db:seed:node

# PowerShell
$env:DATABASE_URL = "postgres://user:pass@host:5432/dbname"
$env:SEED_CONFIRM = "true"
npm run db:seed:node
```

Notas importantes sobre seeds:
- El script Node **requiere** `SEED_CONFIRM=true` por seguridad para evitar
  ejecuciones accidentales contra producción.
- El SQL usa `ON CONFLICT DO NOTHING`, por lo que no sobreescribe filas
  existentes, pero igual es buena práctica hacer un backup (ver abajo).
- Antes de aplicar seeds en producción, hacé un volcado con `pg_dump`:

```bash
pg_dump "$DATABASE_URL" > backup_before_seeds.sql
```

### Hacer backup (recomendado)

Usá `pg_dump` para exportar la base antes de ejecutar migraciones o seeds:

```bash
pg_dump "$DATABASE_URL" > backup-$(date +%Y%m%d-%H%M).sql
```

### Seguridad y variables de entorno

- `SUPABASE_SERVICE_ROLE_KEY` es una clave con privilegios elevados: **nunca
  ponerla en variables públicas** (no prefijarla con `NEXT_PUBLIC_`). Debe
  residir únicamente en el entorno de servidor (Vercel Secrets, env vars
  del host). El código ya usa `createAdminClient()` solo en componentes de
  servidor y route handlers.
- `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` sí son para el
  cliente y deben estar en `.env` o en la configuración de despliegue.

### Integración continua (sugerencia mínima)

Agregar un workflow que ejecute `npm ci`, `npm test` y `npm run build` en
cada push/PR es recomendable. Ejemplo simple (GitHub Actions):

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: npm ci
      - run: npm test
      - run: npm run build
```

### Qué cambié en esta rama / commit

- Se corrigió la visibilidad de reservas para que `guest_email` también
  permita que usuarios vean reservas públicas con su email.
- Se añadió endpoint seguro para cancelar (`/api/my-bookings/[id]`).
- Se añadió autopoblado del formulario público desde Server Components.
- Se añadieron seeds (`supabase/seeds/seed_all.sql`) y un seeder Node
  (`scripts/seed.js`) que requiere confirmación.
- Se agregó test-suite con Jest + Testing Library para los componentes y
  endpoints principales.

Si querés, agrego el workflow de CI al repo o preparo una rama para deploy.
