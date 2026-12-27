import { apiFetch, apiFetchBlob } from "./client";
import { API_ENDPOINTS } from "./endpoints";

export type TicketPdfModo = "generacion" | "reimpresion";

export type VentaHistorialApi = {
  id: string;
  folio: string | number;
  estado: string;
  subtotal: string | number;
  descuento: string | number;
  costo_envio: string | number;
  total: string | number;
  fecha_creacion: string;
  fecha_cancelacion?: string | null;
  motivo_cancelacion?: string | null;
  observaciones?: string | null;
  cliente_id?: string | null;
  cliente_nombre?: string | null;
  cliente_telefono?: string | null;
  cliente_email?: string | null;
  vendedor_id?: string | null;
  vendedor_nombre?: string | null;
  vendedor_email?: string | null;
  total_productos: string | number;
  total_pagado: string | number;
  metodos_pago?: string | null;
};

export type VentaDetalleApi = {
  id: string;
  variante_id: string;
  cantidad: string | number;
  precio_unitario: string | number;
  importe: string | number;
  sku?: string | null;
  codigo_barras?: string | null;
  producto_id: string;
  producto_nombre: string;
  talla_nombre?: string | null;
  color_nombre?: string | null;
  color_hex?: string | null;
};

export type VentaPagoApi = {
  id: string;
  monto: string | number;
  metodo: string;
  referencia_externa?: string | null;
  fecha_pago: string;
  concepto: string;
  estado: string;
  usuario_nombre?: string | null;
};

export type VentaHistorialDetalleApi = {
  venta: VentaHistorialApi & {
    cliente_telefono?: string | null;
    cliente_email?: string | null;
    vendedor_email?: string | null;
  };
  detalles: VentaDetalleApi[];
  pagos: VentaPagoApi[];
};

export type ListVentasHistorialParams = {
  q?: string;
  estado?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  metodo?: string;
  vendedor_id?: string | number;
  cliente_id?: string | number;
  limit?: number;
  offset?: number;
};

export type ListVentasHistorialResponse = {
  ok: boolean;
  data: VentaHistorialApi[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
};

export type GetVentaHistorialDetalleResponse = {
  ok: boolean;
  data: VentaHistorialDetalleApi;
};

export type VentaItem = {
  variante_id: string | number;
  cantidad: number;
  precio_unitario?: number | null;
};

export type CreditoVentaPOSPayload = {
  enganche: number;
  metodo_enganche?: string | null;
  referencia_enganche?: string | null;
  plazo_meses: number;
  frecuencia_pago: "SEMANAL" | "QUINCENAL" | "MENSUAL";
  fecha_primer_vencimiento: string;
};

export type VentaPOSPayload = {
  cliente_id?: string | number | null;
  vendedor_id: string | number;
  items: VentaItem[];
  descuento?: number;
  costo_envio?: number;
  cupon_codigo?: string | null;
  metodo_pago: string;
  referencia_externa?: string | null;
  tipo?: string;
  credito?: CreditoVentaPOSPayload;
};

export type ApartadoPayload = {
  cliente_id?: string | number | null;
  vendedor_id: string | number;
  items: VentaItem[];
  fecha_limite_apartado?: string | null;
  anticipo: number;
  metodo_pago: string | null;
  referencia_externa?: string | null;
  notas?: string | null;
  tipo?: string;
};

export type ConfiguracionMostrador = {
  pos: {
    permitirVentaSinCliente: boolean;
    permitirDescuentosManuales: boolean;
    descuentoManualMaximoPercent: number;
    requerirCorteAbierto: boolean;
    permitirCambioEfectivo: boolean;
    imprimirTicketAlFinalizar: boolean;
    metodoPagoDefault: string;
  };
  apartados: {
    anticipoNoReembolsable: boolean;
    diasAviso: number;
    diasLimiteDefault: number;
    montoMinimoAnticipo: number;
    porcentajeMinimoAnticipo: number;
    permitirAbonos: boolean;
    politica: string;
    soloClientesAutorizados: boolean;
    vencerAutomaticamente: boolean;
  };
};

export type ValidarCuponPOSPayload = {
  codigo: string;
  items: Array<{ variante_id: string; cantidad: number }>;
  cliente_id?: string | number | null;
};

export type CuponPOS = {
  codigo: string;
  acumulable: boolean;
  subtotal: number;
  descuento: number;
};

export type TipoMovimientoCaja = "ENTRADA" | "RETIRO";

export type MovimientoCajaPayload = {
  tipo: TipoMovimientoCaja;
  monto: number;
  motivo: string;
};

export type MovimientoCaja = {
  id: string | number;
  tipo: TipoMovimientoCaja;
  monto: number;
  motivo: string;
  created_at: string;
};

export type CancelarVentaPOSPayload = {
  motivo: string;
  metodo_reembolso?: string | null;
  referencia_reembolso?: string | null;
};

export type CancelarVentaPOSResponse = {
  ok: boolean;
  msg?: string;
  data: {
    venta: Pedido;
    reembolso: { id: string; monto: string | number; metodo: string } | null;
    stock_reintegrado: Array<{ variante_id: string; cantidad: number }>;
  };
};

export type CerrarCortePayload = {
  usuario_id: string | number;
  total_real: number;
  observaciones?: string | null;
};

export type Pedido = {
  id: string | number;
  cliente_id?: string | number | null;
  vendedor_id: string | number;
  tipo: "VENTA_POS" | "APARTADO" | string;
  estado: "PENDIENTE" | "PAGADO" | "CANCELADO" | string;
  subtotal: number;
  descuento: number;
  costo_envio: number;
  total: number;
  cupon_id?: string | number | null;
  fecha_limite_apartado?: string | null;
  fecha_creacion?: string;
  folio?: string | number;
  credito?: {
    id: string;
    monto_financiado: string | number;
    saldo_pendiente: string | number;
    enganche: string | number;
    estado: string;
  } | null;
  cuotas?: unknown[];
  enganche_pago?: unknown | null;
  idempotent_replay?: boolean;
};

export type CorteMetodoDesgloseApi = {
  codigo: string;
  nombre: string;
  total: string | number;
  operaciones: string | number;
  afecta_caja: boolean;
  permite_cambio: boolean;
  es_credito: boolean;
  activo_pos: boolean;
};

export type CorteConceptoDesgloseApi = {
  codigo: string;
  nombre: string;
  total: string | number;
  operaciones: string | number;
};

export type CorteCobranzaCreditosApi = {
  enganches: string | number;
  operaciones_enganches: string | number;
  abonos: string | number;
  operaciones_abonos: string | number;
  liquidaciones: string | number;
  operaciones_liquidaciones: string | number;
  total: string | number;
};

export type CorteFinanciamientoCreditosApi = {
  ventas_credito: string | number;
  monto_ventas_credito: string | number;
  enganches_pactados: string | number;
  monto_financiado: string | number;
};

export type CorteCaja = {
  id: string | number;
  usuario_id: string | number;
  usuario_nombre?: string;
  inicio_turno: string;
  fin_turno?: string | null;
  fondo_inicial?: string | number;
  total_sistema: string | number;
  total_real: string | number | null;
  observaciones?: string | null;
  desglose_metodos?: CorteMetodoDesgloseApi[];
  desglose_conceptos?: CorteConceptoDesgloseApi[];
  cobranza_creditos?: CorteCobranzaCreditosApi;
  financiamiento_creditos?: CorteFinanciamientoCreditosApi;
  movimientos_caja?: {
    items: MovimientoCaja[];
    entradas: number;
    retiros: number;
    neto: number;
  };
  totales_metodos?: {
    total_caja?: string | number;
    total_pagos?: string | number;
    efectivo_esperado?: string | number;
  };
  resumen?: {
    fondo_inicial?: string | number;
    total_efectivo?: string | number;
    total_tarjeta?: string | number;
    total_transferencia?: string | number;
    total_pagos?: string | number;
    efectivo_esperado?: string | number;
  };
};

export type AbrirCortePayload = {
  fondo_inicial: number;
};

export type PedidoResponse = {
  ok: boolean;
  data: Pedido | null;
};

export type CorteCajaResponse = {
  ok: boolean;
  data: CorteCaja | null;
};

export type HistorialCortesResponse = {
  ok: boolean;
  data: CorteCaja[];
};

function buildQuery(params: ListVentasHistorialParams = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    searchParams.set(key, String(value));
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export const ventasApi = {
  crearVentaPOS: (payload: VentaPOSPayload, idempotencyKey: string) =>
    apiFetch<PedidoResponse>(API_ENDPOINTS.ventas.pos, {
      method: "POST",
      body: payload,
      headers: { "Idempotency-Key": idempotencyKey },
    }),

  cancelarVentaPOS: (id: string | number, payload: CancelarVentaPOSPayload) =>
    apiFetch<CancelarVentaPOSResponse>(API_ENDPOINTS.ventas.cancelarPos(id), {
      method: "POST",
      body: payload,
    }),

  crearApartado: (payload: ApartadoPayload) =>
    apiFetch<PedidoResponse>(API_ENDPOINTS.ventas.apartados, {
      method: "POST",
      body: payload,
    }),

  getConfiguracion: () =>
    apiFetch<{ ok: boolean; data: ConfiguracionMostrador }>(
      API_ENDPOINTS.ventas.configuracion,
      { method: "GET" },
    ),

  validarCupon: (payload: ValidarCuponPOSPayload) =>
    apiFetch<{ ok: boolean; data: CuponPOS }>(
      API_ENDPOINTS.ventas.validarCupon,
      { method: "POST", body: payload },
    ),

  registrarMovimientoCaja: (payload: MovimientoCajaPayload) =>
    apiFetch<{ ok: boolean; data: MovimientoCaja }>(
      API_ENDPOINTS.ventas.movimientosCaja,
      { method: "POST", body: payload },
    ),

  abrirCorte: (payload: AbrirCortePayload) =>
    apiFetch<CorteCajaResponse>(API_ENDPOINTS.ventas.abrirCorte, {
      method: "POST",
      body: payload,
    }),

  getCorteActual: () =>
    apiFetch<CorteCajaResponse>("/corte-caja/actual", {
      method: "GET",
      withAuth: true,
    }),

  cerrarCorte: (id: string | number, payload: CerrarCortePayload) =>
    apiFetch<CorteCajaResponse>(API_ENDPOINTS.ventas.cerrarCorte(id), {
      method: "POST",
      body: payload,
    }),

  getHistorialCortes: () =>
    apiFetch<HistorialCortesResponse>(API_ENDPOINTS.ventas.historialCortes, {
      method: "GET",
    }),

  getCorteById: (id: string | number) =>
    apiFetch<CorteCajaResponse>(`/corte-caja/${id}`, {
      method: "GET",
      withAuth: true,
    }),

  getTicketPdf: (id: string | number, modo: TicketPdfModo = 'reimpresion') =>
    apiFetchBlob(`${API_ENDPOINTS.ventas.ventaTicketPdf(id)}?modo=${modo}`, { method: "GET" }),

  list: (params?: ListVentasHistorialParams) =>
    apiFetch<ListVentasHistorialResponse>(
      `${API_ENDPOINTS.ventas.historial}${buildQuery(params)}`,
      {
        method: "GET",
        withAuth: true,
      },
    ),

  getById: (id: string | number) =>
    apiFetch<GetVentaHistorialDetalleResponse>(
      API_ENDPOINTS.ventas.historialById(id),
      {
        method: "GET",
        withAuth: true,
      },
    ),
};

