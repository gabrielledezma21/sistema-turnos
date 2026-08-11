// Los días y horarios de atención ahora se configuran desde el panel
// de administración (/admin) y viven en las tablas availability_rules
// y availability_exceptions de Supabase — ver supabase/schema.sql.

export const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export const DAY_NAMES_SHORT = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];
