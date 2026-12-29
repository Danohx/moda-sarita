/** Día local en formato YYYY-MM-DD, desplazado los días indicados. */
export function dia(desplazamiento = 0) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + desplazamiento);
  return fecha.toLocaleDateString("en-CA");
}

export const manana = () => dia(1);

export function formatDate(value?: string | null) {
  if (!value) return "—";
  // Una fecha sin hora se leería como UTC y se vería un día antes en México.
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-MX", { dateStyle: "medium" }).format(date);
}
