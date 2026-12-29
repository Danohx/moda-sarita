// Sin decimales en precios cerrados ($100) y siempre con dos en los demás ($99.50).
const entero = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});
const conCentavos = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export function formatMoney(value: unknown) {
  const numericValue = Number(value ?? 0);
  if (!Number.isFinite(numericValue)) return entero.format(0);
  const centavos = Math.round(numericValue * 100);
  return (centavos % 100 === 0 ? entero : conCentavos).format(centavos / 100);
}

export function formatDateTime(value: string) {
  return new Date(value).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
}
