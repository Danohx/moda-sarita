import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Box,
  CalendarClock,
  Check,
  DollarSign,
  Image,
  Megaphone,
  Package,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@shared/context/AuthContext";
import type {
  DashboardData,
  DashboardProductoCritico,
  DashboardRangeKey,
} from "@shared/api/dashboard.api";
import CajaCard from "@admin/components/components/dashboard/CajaCard";
import FilaDashboard from "@admin/components/components/dashboard/FilaDashboard";
import IngresosChart from "@admin/components/components/dashboard/IngresosChart";
import {
  formatFecha,
  formatMoney,
  formatNumber,
  todayYmd,
} from "@admin/utils/reportesFormat";
import { dashboardService } from "../../services/dashboard.service";
import { canAccess, getCurrentUserId } from "../../utils/permissions";
import styles from "../../../styles/Dashboard.module.css";

type Metric = {
  title: string;
  value: string;
  detail: string;
  icon: React.ElementType;
};

type Periodo = { range: DashboardRangeKey; from?: string; to?: string };

const LIMITES = {
  topLimit: 5,
  actividadLimit: 5,
  alertasLimit: 3,
  productosCriticosLimit: 6,
};

const AUTO_REFRESH_KEY = "moda-sarita-dashboard-auto-refresh";
const AUTO_REFRESH_MS = 60_000;

const QUICK_ACTIONS = [
  {
    label: "Nueva venta",
    icon: ShoppingBag,
    to: "/pos",
    permissions: ["ventas.pos.create"],
  },
  {
    label: "Registrar cliente",
    icon: UserPlus,
    to: "/customers",
    permissions: ["clientes.clientes.create"],
  },
  {
    label: "Ajustar inventario",
    icon: SlidersHorizontal,
    to: "/inventory",
    permissions: ["inventario.movimientos.create"],
  },
  {
    label: "Corte de caja",
    icon: Wallet,
    to: "/corte",
    permissions: [
      "ventas.corte_caja.read",
      "ventas.corte_caja.create",
      "ventas.corte_caja.close",
    ],
  },
];

const RANGE_OPTIONS: Array<{ label: string; value: DashboardRangeKey }> = [
  { label: "Hoy", value: "today" },
  { label: "7 días", value: "7d" },
  { label: "30 días", value: "30d" },
  { label: "Este mes", value: "month" },
  { label: "Personalizado", value: "custom" },
];

const TIPO_CRITICO: Record<string, string> = {
  SIN_STOCK: "Sin stock",
  BAJO_STOCK: "Bajo stock",
  SIN_IMAGEN: "Sin imagen",
  SIN_CATEGORIA: "Sin categoría",
};

function formatRelativeTime(value: string | null) {
  if (!value) return "Fecha no disponible";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) return "Hace unos segundos";
  if (diffMinutes < 60) return `Hace ${diffMinutes} min`;
  if (diffHours < 24) return `Hace ${diffHours} h`;
  if (diffDays < 7) return `Hace ${diffDays} día${diffDays === 1 ? "" : "s"}`;

  return formatFecha(value);
}

function getActivityIcon(tipo: string, severity?: string) {
  if (severity === "alta") return AlertCircle;

  const icons: Record<string, React.ElementType> = {
    PEDIDO: ShoppingBag,
    PAGO: DollarSign,
    INVENTARIO: Package,
    CLIENTE: UserPlus,
    CORTE_CAJA: Wallet,
    BAJO_STOCK: AlertCircle,
    APARTADO_POR_VENCER: CalendarClock,
    APARTADO_VENCIDO: AlertCircle,
  };

  return icons[tipo] ?? Megaphone;
}

function getAlertAction(tipo: string, referenciaId: string) {
  if (tipo === "BAJO_STOCK") {
    return {
      label: "Ver inventario",
      to: `/inventory?varianteId=${encodeURIComponent(referenciaId)}`,
    };
  }

  if (tipo === "APARTADO_POR_VENCER" || tipo === "APARTADO_VENCIDO") {
    return { label: "Ver apartados", to: "/orders?tipo=APARTADO" };
  }

  return undefined;
}

function getCriticalIcon(item: DashboardProductoCritico) {
  if (item.tipo === "SIN_IMAGEN") return Image;
  if (item.tipo === "SIN_CATEGORIA") return Box;
  return AlertCircle;
}

function getCriticalAction(item: DashboardProductoCritico) {
  if (item.varianteId) {
    return {
      label: "Ver inventario",
      to: `/inventory?productoId=${encodeURIComponent(
        item.productoId,
      )}&varianteId=${encodeURIComponent(item.varianteId)}`,
    };
  }

  return {
    label: "Ver producto",
    to: `/products/${item.productoId}`,
  };
}

function getRangeDescription({ from, to }: DashboardData["range"]) {
  return from === to
    ? formatFecha(from)
    : `${formatFecha(from)} al ${formatFecha(to)}`;
}

function errorDeRango(from: string, to: string) {
  if (!from || !to) return null;
  if (from > to)
    return "La fecha inicial no puede ser posterior a la fecha final.";
  const dias = (Date.parse(to) - Date.parse(from)) / 86_400_000;
  if (dias > 366) return "El periodo no puede ser mayor a un año.";
  return null;
}

// Una tarjeta por cada dato que la API entregó: los demás no están permitidos.
function getMetrics({ resumen: r, alcance }: DashboardData): Metric[] {
  const metrics: Metric[] = [];
  const propio = alcance === "PROPIO";

  if (r.ingresosPeriodo !== undefined) {
    metrics.push({
      title: propio ? "Mis cobros" : "Ingresos",
      value: formatMoney(r.ingresosPeriodo),
      icon: DollarSign,
      detail: `${formatNumber(r.pagosPeriodo)} pagos`,
    });
  }

  if (r.ventasPeriodo !== undefined) {
    metrics.push({
      title: propio ? "Mis ventas" : "Ventas",
      value: formatNumber(r.ventasPeriodo),
      icon: ShoppingBag,
      detail: `${formatMoney(r.ticketPromedioPeriodo)} ticket prom.`,
    });
  }

  if (r.productosBajoStock !== undefined) {
    metrics.push({
      title: "Bajo stock",
      value: formatNumber(r.productosBajoStock),
      icon: Package,
      detail: r.variantesSinStock
        ? `${formatNumber(r.variantesSinStock)} variantes sin stock`
        : `${formatNumber(r.productosActivos)} productos activos`,
    });
  }

  if (r.pedidosWebPendientes !== undefined) {
    metrics.push({
      title: "Pedidos web por atender",
      value: formatNumber(r.pedidosWebPendientes),
      icon: Box,
      detail: "Sin enviar",
    });
  }

  if (r.apartadosActivos !== undefined) {
    metrics.push({
      title: "Apartados activos",
      value: formatNumber(r.apartadosActivos),
      icon: CalendarClock,
      detail: r.apartadosVencidos
        ? `${formatNumber(r.apartadosVencidos)} vencidos`
        : `${formatNumber(r.apartadosPorVencer)} por vencer`,
    });
  }

  if (r.clientesTotales !== undefined) {
    metrics.push({
      title: "Clientes",
      value: formatNumber(r.clientesTotales),
      icon: Users,
      detail: "Activos",
    });
  }

  return metrics;
}

function leerAutoRefresh(clave: string) {
  try {
    return localStorage.getItem(clave) !== "false";
  } catch {
    return true;
  }
}

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = getCurrentUserId(user);
  const autoRefreshKey = `${AUTO_REFRESH_KEY}:${userId}`;

  const [periodo, setPeriodo] = useState<Periodo>({ range: "7d" });
  const [personalizado, setPersonalizado] = useState(false);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(() =>
    leerAutoRefresh(autoRefreshKey),
  );
  const consulta = useRef(0);

  // Al actualizar se conservan los datos en pantalla hasta tener los nuevos, y
  // solo cuenta la última consulta.
  const load = useCallback(async () => {
    const id = ++consulta.current;

    try {
      setLoading(true);
      const data = await dashboardService.getData({ ...periodo, ...LIMITES });
      if (id !== consulta.current) return;
      setDashboard(data);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      if (id !== consulta.current) return;
      setError(
        err instanceof Error ? err.message : "No se pudo cargar el dashboard.",
      );
    } finally {
      if (id === consulta.current) setLoading(false);
    }
  }, [periodo]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void load();
    };

    const intervalId = window.setInterval(refreshIfVisible, AUTO_REFRESH_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [autoRefresh, load]);

  function handleToggleAutoRefresh() {
    const next = !autoRefresh;
    setAutoRefresh(next);
    try {
      localStorage.setItem(autoRefreshKey, String(next));
    } catch {
      // Sin localStorage, el botón funciona durante la sesión.
    }
  }

  function handleRange(range: DashboardRangeKey) {
    setPersonalizado(range === "custom");
    // El rango personalizado se consulta al aplicarlo, no al elegirlo.
    if (range !== "custom") setPeriodo({ range });
  }

  const errorRango = errorDeRango(customFrom, customTo);
  const quickActions = QUICK_ACTIONS.filter((action) =>
    canAccess(user, { permissions: action.permissions }),
  );
  const metrics = dashboard ? getMetrics(dashboard) : [];
  const ventasPorDia = dashboard?.ventasPorDia ?? null;
  const canal = dashboard?.resumen.ventasPorCanal;
  const caja = dashboard?.cajaActual ?? null;
  const propio = dashboard?.alcance === "PROPIO";
  // La API no envía alertas de stock si están desactivadas en Configuración.
  const alertasStockApagadas =
    dashboard?.resumen.variantesBajoStock !== undefined &&
    dashboard.resumen.variantesBajoStock > 0 &&
    !dashboard.productosCriticos?.some((item) =>
      ["SIN_STOCK", "BAJO_STOCK"].includes(item.tipo),
    );

  return (
    <div className={styles.dashboard}>
      <div className={styles.dashboardToolbar}>
        <div>
          <h2 className={styles.dashboardTitle}>Dashboard</h2>
          <p className={styles.dashboardSubtitle}>
            {dashboard
              ? `${getRangeDescription(dashboard.range)}${propio ? " · Solo tus ventas" : ""}`
              : "Cargando periodo..."}
          </p>
        </div>

        <div className={styles.toolbarActions}>
          <div className={styles.rangeButtons}>
            {RANGE_OPTIONS.map((option) => {
              const activo =
                option.value === (personalizado ? "custom" : periodo.range);
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={activo}
                  className={`${styles.rangeButton} ${
                    activo ? styles.rangeButtonActive : ""
                  }`}
                  onClick={() => handleRange(option.value)}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={autoRefresh}
            title="Actualizar cada 60 segundos"
            className={`${styles.autoRefreshButton} ${
              autoRefresh ? styles.autoRefreshActive : ""
            }`}
            onClick={handleToggleAutoRefresh}
          >
            Auto 60s
          </button>

          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className={styles.refreshButton}
          >
            <RefreshCw
              size={16}
              className={loading ? styles.spinning : undefined}
            />
            Actualizar
          </button>
        </div>
      </div>

      {personalizado && (
        <form
          className={styles.customRangeBox}
          onSubmit={(event) => {
            event.preventDefault();
            setPeriodo({ range: "custom", from: customFrom, to: customTo });
          }}
        >
          <label>
            Desde
            <input
              type="date"
              required
              max={todayYmd()}
              value={customFrom}
              onChange={(event) => setCustomFrom(event.target.value)}
            />
          </label>

          <label>
            Hasta
            <input
              type="date"
              required
              max={todayYmd()}
              value={customTo}
              onChange={(event) => setCustomTo(event.target.value)}
            />
          </label>

          <button
            type="submit"
            className={styles.applyRangeButton}
            disabled={!customFrom || !customTo || errorRango !== null}
          >
            Aplicar rango
          </button>

          {errorRango ? (
            <span className={styles.rangeError} role="alert">
              {errorRango}
            </span>
          ) : null}
        </form>
      )}

      {error && (
        <div className={styles.errorBanner} role="alert">
          <AlertCircle size={18} />
          <span>
            {error}
            {dashboard ? " Se muestran los últimos datos cargados." : ""}
          </span>
        </div>
      )}

      {quickActions.length > 0 && (
        <div className={styles.quickActions}>
          {quickActions.map(({ label, to, icon: Icon }) => (
            <button
              key={label}
              type="button"
              className={styles.quickActionButton}
              onClick={() => navigate(to)}
            >
              <span>
                <Icon size={17} />
              </span>
              {label}
            </button>
          ))}
        </div>
      )}

      {!dashboard && loading && (
        <div className={styles.chartPlaceholder}>
          <RefreshCw size={44} className={styles.spinning} />
          <p>Cargando dashboard...</p>
        </div>
      )}

      {metrics.length > 0 && (
        <div className={styles.metricsGrid}>
          {metrics.map(({ title, value, detail, icon: Icon }) => (
            <div key={title} className={styles.metricCard}>
              <div className={styles.metricTop}>
                <div className={styles.metricIcon}>
                  <Icon size={22} />
                </div>
                <span className={styles.metricChange}>{detail}</span>
              </div>

              <div className={styles.metricBody}>
                <p className={styles.metricTitle}>{title}</p>
                <h3 className={styles.metricValue}>{value}</h3>
              </div>
            </div>
          ))}
        </div>
      )}

      {(ventasPorDia || caja) && (
        <div
          className={`${styles.dashboardMainGrid} ${
            ventasPorDia && caja ? "" : styles.singleColumn
          }`}
        >
          {ventasPorDia && (
            <div className={styles.chartCard}>
              <div className={styles.chartHeader}>
                <div>
                  <h3>{propio ? "Mis cobros por día" : "Ingresos por día"}</h3>
                  <p>
                    Total: {formatMoney(dashboard?.resumen.ingresosPeriodo)}
                    {canal
                      ? ` · Ventas: ${formatNumber(canal.mostrador)} en mostrador, ${formatNumber(canal.web)} en línea, ${formatNumber(canal.apartados)} apartados liquidados`
                      : ""}
                  </p>
                </div>
              </div>

              <div className={styles.chartContainer}>
                {ventasPorDia.some((item) => item.totalIngresos !== 0) ? (
                  <IngresosChart data={ventasPorDia} />
                ) : (
                  <div className={styles.chartPlaceholder}>
                    <TrendingUp size={44} />
                    <p>Sin ingresos en este periodo</p>
                    <span>Los cobros confirmados aparecerán aquí por día.</span>
                  </div>
                )}
              </div>

              {lastUpdated && (
                <p className={styles.lastUpdated}>
                  Última actualización:{" "}
                  {lastUpdated.toLocaleTimeString("es-MX")}
                </p>
              )}
            </div>
          )}

          {caja && (
            <CajaCard
              caja={caja}
              esPropia={caja.abierta && caja.usuarioId === userId}
            />
          )}
        </div>
      )}

      {dashboard && (
        <div className={styles.bottomGrid}>
          <div className={`${styles.sectionCard} ${styles.alertsCard}`}>
            <div className={styles.sectionHeader}>
              <h3>Alertas operativas</h3>
            </div>

            <div className={styles.activityList}>
              {dashboard.alertasOperativas.map((alerta) => (
                <FilaDashboard
                  key={`${alerta.tipo}-${alerta.referenciaId}`}
                  icon={getActivityIcon(alerta.tipo, alerta.severidad)}
                  tono="alerta"
                  title={alerta.titulo}
                  description={alerta.detalle}
                  accion={getAlertAction(alerta.tipo, alerta.referenciaId)}
                />
              ))}
              {dashboard.alertasOperativas.length === 0 && (
                <FilaDashboard
                  icon={Check}
                  title="Sin alertas activas"
                  description={
                    alertasStockApagadas
                      ? "Los avisos de bajo stock están desactivados en Configuración."
                      : "No hay pendientes que atender."
                  }
                />
              )}
            </div>
          </div>

          {dashboard.productosCriticos && (
            <div className={`${styles.sectionCard} ${styles.criticalCard}`}>
              <div className={styles.sectionHeader}>
                <h3>Productos críticos</h3>
              </div>

              <div className={styles.activityList}>
                {dashboard.productosCriticos.map((item) => (
                  <FilaDashboard
                    key={`${item.tipo}-${item.productoId}-${item.varianteId ?? "base"}`}
                    icon={getCriticalIcon(item)}
                    tono={item.severidad === "alta" ? "alerta" : "aviso"}
                    title={item.nombre}
                    description={item.detalle}
                    meta={TIPO_CRITICO[item.tipo] ?? item.tipo}
                    accion={getCriticalAction(item)}
                  />
                ))}
                {dashboard.productosCriticos.length === 0 && (
                  <FilaDashboard
                    icon={Check}
                    title={
                      alertasStockApagadas
                        ? "Avisos de bajo stock desactivados"
                        : "Inventario en buen estado"
                    }
                    description={
                      alertasStockApagadas
                        ? "Hay productos por resurtir. Actívalos en Configuración para verlos aquí."
                        : "No hay productos sin stock, sin imagen ni sin categoría."
                    }
                  />
                )}
              </div>
            </div>
          )}

          {dashboard.topProductos && (
            <div className={`${styles.sectionCard} ${styles.productsCard}`}>
              <div className={styles.sectionHeader}>
                <h3>Productos más vendidos</h3>
              </div>

              <div className={styles.productList}>
                {dashboard.topProductos.map((product, index) => (
                  <div key={product.productoId} className={styles.productItem}>
                    <div className={styles.productLeft}>
                      <span className={styles.productRank}>#{index + 1}</span>

                      <div className={styles.productIcon}>
                        {product.imagenPrincipal ? (
                          <img
                            src={product.imagenPrincipal}
                            alt={product.nombre}
                            className={styles.productImage}
                          />
                        ) : (
                          <Image size={18} />
                        )}
                      </div>

                      <div>
                        <p className={styles.productName}>{product.nombre}</p>
                        <span className={styles.productMeta}>
                          {formatNumber(product.unidadesVendidas)} unidades
                          vendidas
                        </span>
                      </div>
                    </div>

                    {product.totalVendido !== null && (
                      <div className={styles.productRevenue}>
                        {formatMoney(product.totalVendido)}
                      </div>
                    )}
                  </div>
                ))}
                {dashboard.topProductos.length === 0 && (
                  <FilaDashboard
                    icon={TrendingUp}
                    title="Sin productos vendidos"
                    description="No hay ventas en el periodo seleccionado."
                  />
                )}
              </div>
            </div>
          )}

          {dashboard.actividadReciente.length > 0 && (
            <div className={`${styles.sectionCard} ${styles.activityCard}`}>
              <div className={styles.sectionHeader}>
                <h3>Actividad reciente</h3>
              </div>

              <div className={styles.activityList}>
                {dashboard.actividadReciente.map((item) => (
                  <FilaDashboard
                    key={`${item.tipo}-${item.referenciaId}`}
                    icon={getActivityIcon(item.tipo)}
                    title={item.titulo}
                    description={item.detalle}
                    meta={formatRelativeTime(item.fecha)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
