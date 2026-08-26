# Horario · Sistema de reserva de turnos

Aplicación web para que profesionales y pequeños negocios administren servicios, disponibilidad y reservas desde un único lugar. Los clientes pueden reservar sin crear una cuenta y gestionar su turno mediante un enlace privado.

La solución utiliza Next.js y Supabase, protege los datos con Row Level Security y evita reservas superpuestas desde la base de datos.

## Demo

[Ver aplicación desplegada](https://sistema-turnos-online.vercel.app/)

## Funcionalidades principales

### Para clientes

- Reserva pública sin registro.
- Selección de servicio, fecha y horario disponible.
- Formulario con nombre, email, teléfono y comentarios.
- Código de referencia y enlace privado de gestión.
- Reprogramación o cancelación mediante token.
- Notificaciones por email cuando Resend está configurado.

### Para profesionales

- Panel protegido para administrar turnos.
- Confirmación y cancelación de reservas.
- Vista diaria, semanal y mensual.
- Búsqueda y filtros por estado, cliente, servicio o fecha.
- Indicadores mensuales y facturación estimada.
- Configuración del horario semanal.
- Excepciones para feriados y aperturas especiales.
- Gestión de servicios, duración y precio.

## Flujo de una reserva

```text
Cliente reserva
      ↓
   Pendiente
   ↙      ↘
Confirmada  Cancelada
```

La disponibilidad se calcula con las reglas semanales, las excepciones y los turnos ya ocupados. Una restricción única en la base de datos evita que dos solicitudes confirmen el mismo horario.

## Tecnologías

| Área | Tecnología |
| --- | --- |
| Framework | Next.js 16 · App Router |
| Lenguaje | TypeScript |
| Interfaz | React 19 |
| Estilos | Tailwind CSS |
| Autenticación y datos | Supabase |
| Base de datos | PostgreSQL |
| Seguridad | Row Level Security |
| Emails | Resend |
| Pruebas | Jest + Testing Library |
| Despliegue | Vercel |

## Decisiones de seguridad

- Las políticas RLS se aplican en PostgreSQL, no solamente en la interfaz.
- La disponibilidad pública no expone nombres, emails, teléfonos ni notas.
- La clave `SUPABASE_SERVICE_ROLE_KEY` se utiliza únicamente en el servidor.
- Los enlaces públicos de gestión usan tokens privados e impredecibles.
- La restricción de fecha y hora evita dobles reservas incluso ante solicitudes simultáneas.
- Las rutas administrativas validan el rol del usuario.

## Estructura principal

```text
app/
├── admin/                    # Dashboard profesional
├── api/                      # Route handlers
├── dashboard/                # Turnos del usuario autenticado
├── reservar/                 # Reserva pública
├── reserva/[token]/          # Gestión mediante enlace privado
└── page.tsx                  # Página principal
components/
├── admin/                    # Agenda, métricas y configuración
├── BookingWidget.tsx         # Flujo de reserva
├── Calendar.tsx              # Calendario
└── TimeSlots.tsx             # Horarios disponibles
lib/
├── supabase/                 # Clientes de navegador y servidor
├── types.ts
└── constants.ts
supabase/
└── initial_setup.sql         # Esquema, políticas y datos iniciales
```

## Instalación local

### Requisitos

- Node.js 20 o superior.
- npm.
- Un proyecto de Supabase.

### Configuración

Clonar e instalar dependencias:

```bash
git clone https://github.com/gabrielledezma21/sistema-turnos.git
cd sistema-turnos
npm install
```

Copiar el archivo de ejemplo:

```bash
cp .env.local.example .env.local
```

Completar las variables:

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key
SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
RESEND_API_KEY=
EMAIL_FROM=Turnos <turnos@tu-dominio.com>
```

> `SUPABASE_SERVICE_ROLE_KEY` es privada y nunca debe utilizar el prefijo `NEXT_PUBLIC_`.

En Supabase, ejecutar `supabase/initial_setup.sql` desde SQL Editor para crear el esquema, las políticas y los datos iniciales.

Iniciar la aplicación:

```bash
npm run dev
```

Abrir [http://localhost:3000](http://localhost:3000).

## Scripts

| Comando | Uso |
| --- | --- |
| `npm run dev` | Inicia el entorno de desarrollo |
| `npm run build` | Valida TypeScript y genera producción |
| `npm start` | Inicia el build generado |
| `npm test` | Ejecuta Jest |
| `npm run lint` | Ejecuta el análisis estático configurado |

## Base de datos

El archivo `supabase/initial_setup.sql` concentra:

- tablas y relaciones;
- políticas Row Level Security;
- reglas de disponibilidad;
- excepciones de calendario;
- servicios de ejemplo;
- restricciones contra superposición.

Antes de modificar una base con información importante se recomienda generar un respaldo:

```bash
pg_dump "$DATABASE_URL" > backup-$(date +%Y%m%d-%H%M).sql
```

## Pruebas

La suite utiliza Jest y Testing Library para validar componentes y flujos principales.

```bash
npm test
```

Para validar el proyecto antes de publicar:

```bash
npm test
npm run build
```

## Despliegue

El proyecto está preparado para Vercel. En producción deben configurarse las mismas variables de entorno utilizadas localmente y establecer `NEXT_PUBLIC_APP_URL` con la URL pública.

Si se habilitan emails, también deben configurarse `RESEND_API_KEY` y un remitente verificado en `EMAIL_FROM`.

## Aprendizajes principales

- Diseño de disponibilidad basada en reglas y excepciones.
- Prevención de conflictos desde la base de datos.
- Autorización mediante RLS y separación entre cliente y servidor.
- Integración de Next.js con Supabase y servicios de email.
- Modelado de estados y flujos de reserva.
- Pruebas de componentes y endpoints.

## Autor

Desarrollado por [Gabriel Ledezma](https://github.com/gabrielledezma21).
