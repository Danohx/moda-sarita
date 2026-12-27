import { apiFetch, apiFetchBlob } from "./client";
import { API_ENDPOINTS } from "./endpoints";

export type PedidoTipo = "WEB" | "PUNTO_VENTA" | "APARTADO";

export type PedidoEstado =
  | "PENDIENTE"
  | "PAGADO"
  | "ENVIADO"
  | "ENTREGADO"
  | "CANCELADO"
  | "DEVUELTO"
  | "ACTIVO"
  | "LIQUIDADO"
  | "VENCIDO";

export type MetodoPago =
  | "EFECTIVO"
  | "TARJETA_CREDITO"
  | "TARJETA_DEBITO"
  | "TRANSFERENCIA"
  | "PAYPAL"
  | "MERCADO_PAGO"
  | "CREDITO_TIENDA";

export type RegistrarAbonoPayload = {
  monto: number;
  metodo: MetodoPago;
  referencia_externa?: string | null;
};

export type LiquidarApartadoPayload = {
  /** null cuando ya no hay saldo por cobrar. */
  metodo: MetodoPago | null;
  referencia_externa?: string | null;
};

export type ReembolsoApartadoModo = "NINGUNO" | "TOTAL" | "PARCIAL";

export type CancelarApartadoPayload = {
  motivo_cancelacion: string;
  reembolso?: {
    modo: ReembolsoApartadoModo;
    monto?: number | null;
    metodo?: MetodoPago | null;
    referencia_externa?: string | null;
  };
};

export type PagoGenerado = {
  id: string;
  pedido_id: string;
  monto: string | number;
  metodo: MetodoPago;
  concepto: string;
  estado: string;
  fecha_pago: string;
};

export type PedidoDetalleAdmin = {
  pedido: PedidoResumen;
  detalles: PedidoDetalleProducto[];
  pagos: PedidoPago[];
  direccion?: PedidoDireccion | null;
};

export type PedidoDireccion = {
  nombre_destinatario: string | null;
  latitud?: number | null;
  longitud?: number | null;
  zona_entrega?: string | null;
  telefono: string | null;
  calle: string | null;
  numero_exterior: string | null;
  numero_interior: string | null;
  colonia: string | null;
  ciudad: string | null;
  estado: string | null;
  codigo_postal: string | null;
  referencias: string | null;
};

type PedidoActionResponse = {
  ok: boolean;
  message: string;
  data: PedidoDetalleAdmin;
  pago_generado?: PagoGenerado;
  reembolso_generado?: PagoGenerado | null;
  politica_reembolso?: {
    modo: ReembolsoApartadoModo;
    total_pagado_neto: number;
    monto_reembolsado: number;
    monto_retenido: number;
  };
};

export type PedidoResumen = {
  id: string;
  folio: number;
  cliente_id: string | null;
  cliente_nombre: string | null;
  vendedor_id: string | null;
  vendedor_nombre?: string | null;
  tipo: PedidoTipo;
  estado: PedidoEstado;
  subtotal: string | number;
  descuento: string | number;
  costo_envio: string | number;
  total: string | number;
  fecha_limite_apartado: string | null;
  fecha_creacion: string;
  motivo_cancelacion: string | null;
  fecha_cancelacion: string | null;
  liquidado_at: string | null;
  observaciones: string | null;
  total_pagado: string | number;
  saldo_pendiente: string | number;
  items_count?: string | number;
  cliente_telefono?: string | null;
  cliente_email?: string | null;
  tipo_entrega?: "RECOGER" | "DOMICILIO" | null;
  metodo_pago_solicitado?: string | null;
  /** Cuándo se cancela solo un pedido web sin pagar. */
  reserva_vence_at?: string | null;
};

export type PedidoDetalleProducto = {
  id: string;
  pedido_id: string;
  variante_id: string;
  cantidad: number;
  precio_unitario: string | number;
  importe: string | number;
  producto_id: string;
  talla_id: number | null;
  color_id: number | null;
  sku: string | null;
  codigo_barras: string | null;
  producto_nombre: string;
  producto_descripcion: string | null;
  talla_nombre: string | null;
  color_nombre: string | null;
  color_hex: string | null;
  imagen_principal: string | null;
};

export type PedidoPago = {
  id: string;
  pedido_id: string;
  monto: string | number;
  metodo: string;
  referencia_externa: string | null;
  fecha_pago: string;
  concepto: string;
  estado: string;
  usuario_id: string | null;
  usuario_email: string | null;
  usuario_nombre: string | null;
};

export type PedidosFilters = {
  tipo?: PedidoTipo;
  estado?: PedidoEstado;
  cliente_id?: string;
  q?: string;
  limit?: number;
  offset?: number;
};

type PedidosResponse = {
  ok: boolean;
  data: PedidoResumen[];
  total: number;
};

type PedidoDetalleResponse = {
  ok: boolean;
  data: PedidoDetalleAdmin;
};

type EstadoWebLogistico = "ENVIADO" | "ENTREGADO";

type EstadoWebResponse = {
  ok: boolean;
  message: string;
  data: PedidoResumen;
};

type PedidoWebActionResponse = {
  ok: boolean;
  msg: string;
  data: unknown;
};

export const pedidosApi = {
  getAll: (filters?: PedidosFilters) =>
    apiFetch<PedidosResponse>(API_ENDPOINTS.pedidos.list, {
      method: "GET",
      query: filters,
    }),

  getById: (id: string | number) =>
    apiFetch<PedidoDetalleResponse>(API_ENDPOINTS.pedidos.byId(id), {
      method: "GET",
    }),

  registrarAbono: (id: string | number, payload: RegistrarAbonoPayload) =>
    apiFetch<PedidoActionResponse>(API_ENDPOINTS.pedidos.abonos(id), {
      method: "POST",
      body: payload,
    }),

  liquidar: (id: string | number, payload: LiquidarApartadoPayload) =>
    apiFetch<PedidoActionResponse>(API_ENDPOINTS.pedidos.liquidar(id), {
      method: "POST",
      body: payload,
    }),

  cambiarEstadoWeb: (id: string | number, estado: EstadoWebLogistico) =>
    apiFetch<EstadoWebResponse>(API_ENDPOINTS.pedidos.estadoWeb(id), {
      method: "PATCH",
      body: { estado },
    }),

  cancelar: (id: string | number, payload: CancelarApartadoPayload) =>
    apiFetch<PedidoActionResponse>(API_ENDPOINTS.pedidos.cancelar(id), {
      method: "POST",
      body: payload,
    }),

  getTicketPdf: (id: string | number) =>
    apiFetchBlob(API_ENDPOINTS.pedidos.ticketPdf(id), {
      method: "GET",
    }),

  getPagoTicketPdf: (id: string | number, pagoId: string | number) =>
    apiFetchBlob(API_ENDPOINTS.pedidos.pagoTicketPdf(id, pagoId), {
      method: "GET",
    }),

  confirmarPagoWeb: (id: string | number, referencia_externa?: string | null) =>
    apiFetch<PedidoWebActionResponse>(
      API_ENDPOINTS.checkout.confirmarPedidoWeb(id),
      {
        method: "POST",
        body: {
          referencia_externa: referencia_externa ?? null,
        },
      },
    ),

  cancelarPedidoWeb: (id: string | number, motivo?: string | null) =>
    apiFetch<PedidoWebActionResponse>(
      API_ENDPOINTS.checkout.cancelarPedidoWeb(id),
      {
        method: "POST",
        body: {
          motivo: motivo ?? null,
        },
      },
    ),
};
