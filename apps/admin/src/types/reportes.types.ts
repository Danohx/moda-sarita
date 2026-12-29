import type { EstadoCredito } from "@admin/types/credito.types";

export type ReporteGroupBy = "day" | "week" | "month";

export type ReporteValor = string | number | null;

export type ReporteFiltros = {
  from: string;
  to: string;
  groupBy: ReporteGroupBy;
  limit?: number;
  offset?: number;
  vendedorId?: string;
  tipo?: string;
  estado?: string;
  metodo?: string;
  categoriaId?: number;
  proveedorId?: number;
};

export type ApiOk<T> = {
  ok: boolean;
  data: T;
  message?: string;
  msg?: string;
};

export type ReporteVentasResumen = {
  ventas_totales?: ReporteValor;
  ingresos_confirmados?: ReporteValor;
  transacciones?: ReporteValor;
  ticket_promedio?: ReporteValor;
  productos_vendidos?: ReporteValor;
  descuentos_totales?: ReporteValor;
  costo_envio_total?: ReporteValor;
  ventas_canceladas?: ReporteValor;
  monto_cancelado?: ReporteValor;
};

export type ReporteInventarioResumen = {
  productos_activos?: ReporteValor;
  variantes_activas?: ReporteValor;
  stock_fisico_total?: ReporteValor;
  stock_apartado_total?: ReporteValor;
  stock_disponible_total?: ReporteValor;
  valor_inventario?: ReporteValor;
  productos_bajo_stock?: ReporteValor;
  productos_sin_stock?: ReporteValor;
};

export type ReporteClientesResumen = {
  total_clientes?: ReporteValor;
  clientes_activos?: ReporteValor;
  clientes_nuevos?: ReporteValor;
  clientes_con_credito?: ReporteValor;
  clientes_con_saldo_deudor?: ReporteValor;
  saldo_deudor_total?: ReporteValor;
  credito_total_autorizado?: ReporteValor;
  clientes_pueden_apartar?: ReporteValor;
  clientes_con_compras_periodo?: ReporteValor;
  clientes_con_apartados_activos?: ReporteValor;
};

export type ReporteFinancieroResumen = {
  ventas_realizadas?: ReporteValor;
  dinero_cobrado?: ReporteValor;
  pagos_confirmados?: ReporteValor;
  reembolsos?: ReporteValor;
  monto_financiado?: ReporteValor;
  saldo_pendiente?: ReporteValor;
  saldo_vencido?: ReporteValor;
  cobranza_credito?: ReporteValor;
  enganches_credito?: ReporteValor;
  abonos_credito?: ReporteValor;
  cortes_cerrados?: ReporteValor;
  diferencia_cortes_total?: ReporteValor;
};

export type ReporteCreditoResumen = {
  creditos_activos?: ReporteValor;
  creditos_en_mora?: ReporteValor;
  creditos_incumplidos?: ReporteValor;
  cuentas_con_saldo?: ReporteValor;
  creditos_liquidados_periodo?: ReporteValor;
  monto_financiado_periodo?: ReporteValor;
  saldo_pendiente_total?: ReporteValor;
  saldo_vencido_total?: ReporteValor;
  cobranza_periodo?: ReporteValor;
  enganches_periodo?: ReporteValor;
  abonos_periodo?: ReporteValor;
  tasa_recuperacion?: ReporteValor;
};

export type ReporteResumenGeneral = {
  ventas_totales?: ReporteValor;
  ingresos_confirmados?: ReporteValor;
  transacciones?: ReporteValor;
  ticket_promedio?: ReporteValor;
  productos_vendidos?: ReporteValor;
  clientes_nuevos?: ReporteValor;
  saldo_deudor_total?: ReporteValor;
  apartados_activos?: ReporteValor;
  apartados_vencidos?: ReporteValor;
  productos_bajo_stock?: ReporteValor;
  productos_sin_stock?: ReporteValor;
  valor_inventario?: ReporteValor;
  diferencia_cortes_total?: ReporteValor;
};

export type ReporteTendenciaVenta = {
  periodo: string;
  ventas_totales: ReporteValor;
  transacciones: ReporteValor;
  productos_vendidos: ReporteValor;
};

export type ReporteMetodoPago = {
  metodo: string;
  total: ReporteValor;
  transacciones?: ReporteValor;
  pagos?: ReporteValor;
};

export type ReporteVentasEmpleado = {
  vendedor_id: string | null;
  vendedor: string;
  ventas: ReporteValor;
  productos_vendidos: ReporteValor;
  total_vendido: ReporteValor;
  ticket_promedio: ReporteValor;
};

export type ReporteProducto = {
  producto_id: string;
  producto: string;
  sku: string | null;
  unidades_vendidas: ReporteValor;
  ingresos: ReporteValor;
  participacion: ReporteValor;
  utilidad_estimada?: ReporteValor;
  margen_estimado_porcentaje?: ReporteValor;
  imagen_principal?: string | null;
};

export type ReporteProductoSinVenta = {
  producto_id: string;
  producto: string;
  sku: string | null;
  stock_disponible?: ReporteValor;
  precio_venta?: ReporteValor;
  imagen_principal?: string | null;
};

export type ReporteInventarioCritico = {
  producto_id: string;
  variante_id: string;
  producto: string;
  talla: string | null;
  color: string | null;
  sku: string | null;
  categoria: string | null;
  stock_fisico: ReporteValor;
  stock_apartado: ReporteValor;
  stock_disponible: ReporteValor;
  stock_minimo: ReporteValor;
  bajo_stock: boolean;
  precio_costo?: ReporteValor;
  precio_venta?: ReporteValor;
  valor_costo?: ReporteValor;
  imagen_principal?: string | null;
};

export type ReporteMovimientosInventario = {
  movimientos?: ReporteValor;
  entradas_unidades?: ReporteValor;
  salidas_unidades?: ReporteValor;
  reservas_unidades?: ReporteValor;
  ajustes?: ReporteValor;
};

export type ReporteClienteFrecuente = {
  cliente_id: string;
  cliente: string;
  telefono: string | null;
  compras: ReporteValor;
  total_comprado: ReporteValor;
  ultima_compra: string | null;
};

export type ReporteClienteTendencia = {
  periodo: string;
  clientes_nuevos: ReporteValor;
};

export type ReporteCuentaCobrar = {
  credito_id: string;
  cliente_id: string;
  cliente_nombre: string;
  telefono: string | null;
  pedido_folio: string | number | null;
  estado: EstadoCredito;
  monto_financiado: ReporteValor;
  saldo_pendiente: ReporteValor;
  total_vencido: ReporteValor;
  proximo_vencimiento: string | null;
  monto_proxima_cuota: ReporteValor;
  datos_calendario_completos: boolean;
  origen: string;
};

export type ReporteApartadosResumen = {
  apartados_creados?: ReporteValor;
  proximos_a_vencer?: ReporteValor;
  apartados_activos?: ReporteValor;
  apartados_liquidados?: ReporteValor;
  apartados_cancelados?: ReporteValor;
  apartados_vencidos?: ReporteValor;
  total_apartado?: ReporteValor;
  total_pagado?: ReporteValor;
  saldo_pendiente?: ReporteValor;
};

export type ReporteApartadoDetalle = {
  pedido_id: string;
  folio: ReporteValor;
  cliente_id: string | null;
  cliente: string | null;
  telefono?: string | null;
  estado: string;
  total: ReporteValor;
  total_pagado: ReporteValor;
  saldo_pendiente: ReporteValor;
  fecha_limite_apartado: string | null;
  fecha_creacion: string;
};

export type ReporteCortesResumen = {
  cortes_cerrados?: ReporteValor;
  total_sistema?: ReporteValor;
  total_real?: ReporteValor;
  diferencia_total?: ReporteValor;
  sobrantes?: ReporteValor;
  faltantes?: ReporteValor;
};

export type ReporteCorteDetalle = {
  corte_id: number;
  usuario_id: string | null;
  responsable: string;
  inicio_turno: string;
  fin_turno: string | null;
  total_sistema: ReporteValor;
  total_real: ReporteValor;
  diferencia: ReporteValor;
  fondo_inicial: ReporteValor;
  observaciones: string | null;
};

export type ReporteCuponesResumen = {
  cupones_usados?: ReporteValor;
  pedidos_con_cupon?: ReporteValor;
  descuento_total?: ReporteValor;
  ventas_con_cupon?: ReporteValor;
  ticket_promedio?: ReporteValor;
};

export type ReporteCuponDetalle = {
  cupon_id: number;
  codigo: string;
  nombre: string | null;
  canal: string | null;
  activo: boolean;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  usos: ReporteValor;
  clientes: ReporteValor;
  descuento: ReporteValor;
  ventas: ReporteValor;
};

export type ReporteExportacion = {
  id: string;
  tipo_reporte: string;
  formato: string;
  filtros: { from?: string; to?: string } | null;
  usuario_nombre: string;
  total_registros: number | null;
  estado: string;
  created_at: string;
};

export type ReporteOpcion<Id extends string | number> = {
  id: Id;
  nombre: string;
};

export type ReporteOpcionesFiltros = {
  vendedores: ReporteOpcion<string>[];
  categorias: ReporteOpcion<number>[];
  proveedores: ReporteOpcion<number>[];
};

export type VentasTabData = {
  resumen: ReporteVentasResumen;
  tendencia: ReporteTendenciaVenta[];
  metodosPago: ReporteMetodoPago[];
  // null: la persona no puede ver el desempeño de empleados.
  empleados: ReporteVentasEmpleado[] | null;
};

export type ProductosTabData = {
  masVendidos: ReporteProducto[];
  menosVendidos: ReporteProducto[];
  sinVentas: ReporteProductoSinVenta[];
};

export type InventarioTabData = {
  resumen: ReporteInventarioResumen;
  critico: ReporteInventarioCritico[];
  movimientos: ReporteMovimientosInventario;
};

export type ClientesTabData = {
  resumen: ReporteClientesResumen;
  tendencia: ReporteClienteTendencia[];
  frecuentes: ReporteClienteFrecuente[];
};

export type CreditoTabData = {
  resumen: ReporteCreditoResumen;
  cuentasCobrar: ReporteCuentaCobrar[];
};

export type ApartadosTabData = {
  resumen: ReporteApartadosResumen;
  detalle: ReporteApartadoDetalle[];
};

export type FinancieroTabData = {
  resumen: ReporteFinancieroResumen;
  metodosPago: ReporteMetodoPago[];
};

export type CortesTabData = {
  resumen: ReporteCortesResumen;
  detalle: ReporteCorteDetalle[];
};

export type CuponesTabData = {
  resumen: ReporteCuponesResumen;
  detalle: ReporteCuponDetalle[];
};

// La pestaña viaja junto a sus datos: así nunca se dibujan los de otra.
export type ReporteTabData =
  | { tab: "ventas"; data: VentasTabData }
  | { tab: "productos"; data: ProductosTabData }
  | { tab: "inventario"; data: InventarioTabData }
  | { tab: "clientes"; data: ClientesTabData }
  | { tab: "credito"; data: CreditoTabData }
  | { tab: "apartados"; data: ApartadosTabData }
  | { tab: "financiero"; data: FinancieroTabData }
  | { tab: "cortes"; data: CortesTabData }
  | { tab: "cupones"; data: CuponesTabData }
  | { tab: "exportaciones"; data: ReporteExportacion[] };

export type ReporteTab = ReporteTabData["tab"];

export type ReporteExportable = Exclude<ReporteTab, "exportaciones">;

export type ReporteExportFormato = "pdf" | "excel";
