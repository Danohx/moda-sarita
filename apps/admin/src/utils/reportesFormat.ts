const ZONA = "America/Mexico_City";

export function formatMoney(value: unknown) {
  const number = Number(value ?? 0);

  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number.isFinite(number) ? number : 0);
}

export function formatNumber(value: unknown) {
  const number = Number(value ?? 0);

  return new Intl.NumberFormat("es-MX").format(
    Number.isFinite(number) ? number : 0,
  );
}

export function formatPercent(value: unknown) {
  const number = Number(value ?? 0);
  return `${(Number.isFinite(number) ? number : 0).toFixed(1)}%`;
}

// "2026-12-28" es un día, no un instante: convertirlo con new Date() lo
// recorrería al día anterior en México.
export function formatFecha(value: string | null | undefined, corta = false) {
  if (!value) return "Sin fecha";
  const soloDia = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(soloDia ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    ...(corta ? {} : { year: "numeric" }),
    timeZone: soloDia ? "UTC" : ZONA,
  }).format(date);
}

export function formatFechaHora(value: string | null | undefined) {
  if (!value) return "Sin fecha";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: ZONA,
  }).format(date);
}

const METODOS_PAGO: Record<string, string> = {
  EFECTIVO: "Efectivo",
  TARJETA_CREDITO: "Tarjeta crédito",
  TARJETA_DEBITO: "Tarjeta débito",
  TRANSFERENCIA: "Transferencia",
  CREDITO_TIENDA: "Crédito tienda",
  PAYPAL: "PayPal",
  MERCADO_PAGO: "Mercado Pago",
};

export function formatMetodoPago(metodo: string) {
  return METODOS_PAGO[metodo] ?? metodo;
}

// El día de negocio es el de México, sin importar el equipo ni UTC.
export function todayYmd() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDaysYmd(days: number) {
  const date = new Date(`${todayYmd()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
