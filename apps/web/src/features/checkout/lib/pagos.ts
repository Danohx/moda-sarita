import type { CuentaPedidoDetalle } from "@shared/api/cuenta.api";

/** Transferencia (total o enganche) que la clienta todavía debe hacer. */
export function transferenciaPendiente({ pedido, pagos }: CuentaPedidoDetalle) {
  if (pedido.tipo !== "WEB" || pedido.estado !== "PENDIENTE") return undefined;
  return pagos.find((pago) => pago.metodo === "TRANSFERENCIA" && pago.estado === "PENDIENTE");
}
