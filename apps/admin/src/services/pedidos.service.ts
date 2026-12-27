import {
  pedidosApi,
  type PedidoDetalleAdmin,
  type PedidoResumen,
  type LiquidarApartadoPayload,
  type RegistrarAbonoPayload,
} from "../../../../shared/api/pedidos.api";

export type OrderStatus =
  | "PENDIENTE"
  | "PAGADO"
  | "ENVIADO"
  | "ENTREGADO"
  | "CANCELADO"
  | "DEVUELTO";

export type ApartadoEstado = "ACTIVO" | "LIQUIDADO" | "CANCELADO" | "VENCIDO";

export type WebEstadoFilter = "TODOS" | OrderStatus;

export type ApartadoEstadoFilter = "TODOS" | ApartadoEstado;

export type Order = {
  id: string;
  orderId: string;
  customer: string;
  items: number;
  total: number;
  status: OrderStatus;
  time: string;
  entrega: "RECOGER" | "DOMICILIO" | null;
  metodoSolicitado: string | null;
  reservaVence: string | null;
};

export type Apartado = {
  id: string;
  folio: number;
  customer: string;
  total: number;
  paid: number;
  remaining: number;
  deadline: string;
  /** Días que faltan para el vencimiento; negativo si ya pasó. */
  diasRestantes: number | null;
  progress: number;
  estado: ApartadoEstado;
};

type ListaParams<Estado> = {
  q?: string;
  estado: "TODOS" | Estado;
  cliente_id?: string;
  offset?: number;
};

export type Pagina<T> = { items: T[]; total: number };

const POR_PAGINA = 30;

function toNumber(value: string | number | null | undefined) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function formatFechaCorta(value?: string | null) {
  if (!value) return "Sin fecha";

  const date = fechaLocal(value);
  if (Number.isNaN(date.getTime())) return "Sin fecha";

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

/** Fecha sin hora: se toma tal cual para que la zona horaria no reste un día. */
function fechaLocal(value: string) {
  return new Date(`${value.slice(0, 10)}T00:00:00`);
}

function diasHasta(value?: string | null) {
  if (!value) return null;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return Math.round((fechaLocal(value).getTime() - hoy.getTime()) / 86_400_000);
}

function formatFechaHora(value?: string | null) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function mapPedidoWeb(pedido: PedidoResumen): Order {
  return {
    id: pedido.id,
    orderId: `#${pedido.folio}`,
    customer: pedido.cliente_nombre || "Cliente no asignado",
    items: toNumber(pedido.items_count),
    total: toNumber(pedido.total),
    status: pedido.estado as OrderStatus,
    time: formatFechaHora(pedido.fecha_creacion),
    entrega: pedido.tipo_entrega ?? null,
    metodoSolicitado: pedido.metodo_pago_solicitado ?? null,
    reservaVence: pedido.reserva_vence_at
      ? formatFechaHora(pedido.reserva_vence_at)
      : null,
  };
}

function mapApartado(pedido: PedidoResumen): Apartado {
  const total = toNumber(pedido.total);
  const paid = toNumber(pedido.total_pagado);
  const remaining = toNumber(pedido.saldo_pendiente);

  const progress =
    total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;

  return {
    id: pedido.id,
    folio: pedido.folio,
    customer: pedido.cliente_nombre || "Cliente no asignado",
    total,
    paid,
    remaining,
    deadline: formatFechaCorta(pedido.fecha_limite_apartado),
    diasRestantes: diasHasta(pedido.fecha_limite_apartado),
    progress,
    estado: pedido.estado as ApartadoEstado,
  };
}

export const pedidosService = {
  async getPedidosWeb(params: ListaParams<OrderStatus>): Promise<Pagina<Order>> {
    const response = await pedidosApi.getAll({
      tipo: "WEB",
      estado: params.estado === "TODOS" ? undefined : params.estado,
      cliente_id: params.cliente_id,
      q: params.q?.trim() || undefined,
      limit: POR_PAGINA,
      offset: params.offset ?? 0,
    });
    return {
      items: (response.data ?? []).map(mapPedidoWeb),
      total: response.total ?? 0,
    };
  },

  async getApartados(
    params: ListaParams<ApartadoEstado>,
  ): Promise<Pagina<Apartado>> {
    const response = await pedidosApi.getAll({
      tipo: "APARTADO",
      estado: params.estado === "TODOS" ? undefined : params.estado,
      cliente_id: params.cliente_id,
      q: params.q?.trim() || undefined,
      limit: POR_PAGINA,
      offset: params.offset ?? 0,
    });
    return {
      items: (response.data ?? []).map(mapApartado),
      total: response.total ?? 0,
    };
  },

  async getById(id: string | number): Promise<PedidoDetalleAdmin> {
    const response = await pedidosApi.getById(id);
    return response.data;
  },

  async registrarAbono(id: string | number, payload: RegistrarAbonoPayload) {
    return pedidosApi.registrarAbono(id, payload);
  },

  async liquidar(id: string | number, payload: LiquidarApartadoPayload) {
    return pedidosApi.liquidar(id, payload);
  },

  async cambiarEstadoWeb(id: string | number, estado: "ENVIADO" | "ENTREGADO") {
    const response = await pedidosApi.cambiarEstadoWeb(id, estado);

    return response.data;
  },

  async cancelar(
    id: string | number,
    payload: Parameters<typeof pedidosApi.cancelar>[1],
  ) {
    return pedidosApi.cancelar(id, payload);
  },

  async abrirTicketPdf(id: string | number) {
    const blob = await pedidosApi.getTicketPdf(id);

    const url = URL.createObjectURL(blob);

    window.open(url, "_blank", "noopener,noreferrer");

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60_000);
  },

  async abrirTicketPagoPdf(id: string | number, pagoId: string | number) {
    const blob = await pedidosApi.getPagoTicketPdf(id, pagoId);

    const url = URL.createObjectURL(blob);

    window.open(url, "_blank", "noopener,noreferrer");

    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 60_000);
  },

  async confirmarPagoWeb(
    id: string | number,
    referencia_externa?: string | null,
  ) {
    const response = await pedidosApi.confirmarPagoWeb(id, referencia_externa);
    return response.data;
  },

  async cancelarPedidoWeb(id: string | number, motivo?: string | null) {
    const response = await pedidosApi.cancelarPedidoWeb(id, motivo);
    return response.data;
  },
};
