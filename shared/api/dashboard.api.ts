import { apiFetch } from "./client";
import { API_ENDPOINTS } from "./endpoints";

export type DashboardRangeKey = "today" | "7d" | "30d" | "month" | "custom";

export type DashboardRange = {
  key: DashboardRangeKey;
  // Ambos días están incluidos.
  from: string;
  to: string;
};

// TIENDA: cifras de toda la tienda. PROPIO: solo las ventas y pagos de quien
// consulta, porque no tiene permiso de reportes.
export type DashboardAlcance = "TIENDA" | "PROPIO";

// Los campos sin permiso no llegan.
export type DashboardResumen = {
  ingresosPeriodo?: number;
  pagosPeriodo?: number;
  ventasPeriodo?: number;
  totalVendidoPeriodo?: number;
  ticketPromedioPeriodo?: number;
  ventasPorCanal?: { mostrador: number; web: number; apartados: number };

  productosBajoStock?: number;
  variantesBajoStock?: number;
  variantesSinStock?: number;
  productosActivos?: number;

  clientesTotales?: number;

  apartadosActivos?: number;
  apartadosPorVencer?: number;
  apartadosVencidos?: number;
  pedidosWebPendientes?: number;
};

export type DashboardCajaActual =
  | { abierta: false; cajasAbiertas: number }
  | {
      abierta: true;
      cajasAbiertas: number;
      corteId: number | string;
      usuarioId: string | null;
      usuarioNombre: string | null;
      inicioTurno: string;
      fondoInicial: number;
      totalCobrado: number;
      totalEfectivo: number;
      totalTarjeta: number;
      totalTransferencia: number;
      efectivoEsperado: number;
    };

export type DashboardVentaDia = {
  fecha: string;
  totalIngresos: number;
  pedidosPagados: number;
};

export type DashboardTopProducto = {
  productoId: string;
  nombre: string;
  imagenPrincipal: string | null;
  unidadesVendidas: number;
  totalVendido: number | null;
};

export type DashboardActividad = {
  tipo: "PEDIDO" | "PAGO" | "INVENTARIO" | "CLIENTE" | "CORTE_CAJA" | string;
  titulo: string;
  detalle: string;
  referenciaId: string;
  fecha: string;
};

export type DashboardAlerta = {
  tipo: "BAJO_STOCK" | "APARTADO_POR_VENCER" | "APARTADO_VENCIDO" | string;
  severidad: "alta" | "media" | "baja" | string;
  titulo: string;
  detalle: string;
  referenciaId: string;
  fecha: string;
};

export type DashboardProductoCritico = {
  tipo: "SIN_STOCK" | "BAJO_STOCK" | "SIN_IMAGEN" | "SIN_CATEGORIA" | string;
  severidad: "alta" | "media" | "baja" | string;
  productoId: string;
  varianteId: string | null;
  nombre: string;
  detalle: string;
  stockDisponible: number | null;
  fecha: string | null;
  prioridad: number;
};

export type DashboardData = {
  range: DashboardRange;
  alcance: DashboardAlcance;
  resumen: DashboardResumen;
  // Las secciones sin permiso llegan en null.
  cajaActual: DashboardCajaActual | null;
  ventasPorDia: DashboardVentaDia[] | null;
  topProductos: DashboardTopProducto[] | null;
  actividadReciente: DashboardActividad[];
  alertasOperativas: DashboardAlerta[];
  productosCriticos: DashboardProductoCritico[] | null;
};

export type DashboardQuery = {
  range?: DashboardRangeKey;
  from?: string;
  to?: string;
  topLimit?: number;
  actividadLimit?: number;
  alertasLimit?: number;
  productosCriticosLimit?: number;
};

type DashboardResponse = {
  ok: boolean;
  data: DashboardData;
};

export const dashboardApi = {
  getData: (query?: DashboardQuery) =>
    apiFetch<DashboardResponse>(API_ENDPOINTS.dashboard.data, {
      method: "GET",
      query,
    }),
};
