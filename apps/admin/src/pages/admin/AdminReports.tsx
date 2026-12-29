import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { reportesApi } from "@shared/api/reportes.api";
import { useAuth } from "@shared/context/AuthContext";
import { canAccess } from "../../utils/permissions";
import ReporteMetricCard from "@admin/components/components/reportes/ReporteMetricCard";
import {
  addDaysYmd,
  formatMoney,
  formatNumber,
  todayYmd,
} from "@admin/utils/reportesFormat";
import type {
  ReporteExportFormato,
  ReporteFiltros,
  ReporteGroupBy,
  ReporteOpcionesFiltros,
  ReporteResumenGeneral,
  ReporteTab,
  ReporteTabData,
} from "@admin/types/reportes.types";
import VentasTab from "@admin/components/components/reportes/VentasTab";
import ProductosTab from "@admin/components/components/reportes/ProductosTab";
import InventarioTab from "@admin/components/components/reportes/InventarioTab";
import ClientesTab from "@admin/components/components/reportes/ClientesTab";
import CreditoTab from "@admin/components/components/reportes/CreditoTab";
import ApartadosTab from "@admin/components/components/reportes/ApartadosTab";
import FinancieroTab from "@admin/components/components/reportes/FinancieroTab";
import CortesTab from "@admin/components/components/reportes/CortesTab";
import CuponesTab from "@admin/components/components/reportes/CuponesTab";
import ExportacionesTab from "@admin/components/components/reportes/ExportacionesTab";
import ReporteFiltrosTab, {
  type FiltrosTab,
} from "@admin/components/components/reportes/ReporteFiltrosTab";
import styles from "../../../styles/AdminReports.module.css";

type PeriodPreset = "today" | "7d" | "15d" | "30d" | "month" | "year" | "custom";

const REPORT_PERMISSIONS = {
  resumen: ["reportes.resumen.view"],
  ventas: ["reportes.ventas.view"],
  productos: ["reportes.productos.view"],
  inventario: ["reportes.inventario.view"],
  clientes: ["reportes.clientes.view"],
  credito: ["reportes.credito.view"],
  apartados: ["reportes.apartados.view"],
  financiero: ["reportes.financiero.view"],
  cortes: ["reportes.cortes.view"],
  cupones: ["reportes.marketing.view"],
  exportaciones: ["reportes.exportaciones.view"],
  empleados: ["reportes.empleados.view"],
  export: ["reportes.export"],
} as const;

type ReportTabConfig = {
  id: ReporteTab;
  label: string;
  permissions: readonly string[];
};

const TABS: ReportTabConfig[] = [
  { id: "ventas", label: "Ventas", permissions: REPORT_PERMISSIONS.ventas },
  {
    id: "productos",
    label: "Productos",
    permissions: REPORT_PERMISSIONS.productos,
  },
  {
    id: "inventario",
    label: "Inventario",
    permissions: REPORT_PERMISSIONS.inventario,
  },
  {
    id: "clientes",
    label: "Clientes",
    permissions: REPORT_PERMISSIONS.clientes,
  },
  { id: "credito", label: "Crédito", permissions: REPORT_PERMISSIONS.credito },
  {
    id: "apartados",
    label: "Apartados",
    permissions: REPORT_PERMISSIONS.apartados,
  },
  {
    id: "financiero",
    label: "Financiero",
    permissions: REPORT_PERMISSIONS.financiero,
  },
  { id: "cortes", label: "Cortes", permissions: REPORT_PERMISSIONS.cortes },
  { id: "cupones", label: "Cupones", permissions: REPORT_PERMISSIONS.cupones },
  {
    id: "exportaciones",
    label: "Exportaciones",
    permissions: REPORT_PERMISSIONS.exportaciones,
  },
];

const PERIODS: { id: PeriodPreset; label: string }[] = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "7 días" },
  { id: "15d", label: "15 días" },
  { id: "30d", label: "30 días" },
  { id: "month", label: "Mes actual" },
  { id: "year", label: "Año actual" },
  { id: "custom", label: "Personalizado" },
];

function parseGroupBy(value: string): ReporteGroupBy {
  if (value === "week") return "week";
  if (value === "month") return "month";
  return "day";
}

// Filas que se piden a la API para las tablas (su máximo).
const LIMITE_TABLA = 200;

// Solo se envían los filtros que usa cada pestaña.
const FILTROS_POR_TAB: Partial<Record<ReporteTab, (keyof FiltrosTab)[]>> = {
  ventas: ["tipo", "vendedorId", "metodo"],
  productos: ["categoriaId", "proveedorId"],
  inventario: ["categoriaId", "proveedorId"],
  apartados: ["estado"],
};

const SIN_OPCIONES: ReporteOpcionesFiltros = {
  vendedores: [],
  categorias: [],
  proveedores: [],
};

function errorDePeriodo(from: string, to: string) {
  if (!from || !to) return "Indica la fecha inicial y la final.";
  if (from > to)
    return "La fecha inicial no puede ser posterior a la fecha final.";
  // Mientras se escribe el año, el navegador envía fechas como 0002-01-01.
  if (from < "2000-01-01") return "Revisa el año de la fecha inicial.";
  return null;
}

function applyPeriodPreset(
  preset: PeriodPreset,
  setFrom: (value: string) => void,
  setTo: (value: string) => void,
) {
  if (preset === "today") {
    setFrom(todayYmd());
    setTo(todayYmd());
    return;
  }

  if (preset === "7d") {
    setFrom(addDaysYmd(-6));
    setTo(todayYmd());
    return;
  }

  if (preset === "15d") {
    setFrom(addDaysYmd(-14));
    setTo(todayYmd());
    return;
  }

  if (preset === "30d") {
    setFrom(addDaysYmd(-29));
    setTo(todayYmd());
    return;
  }

  if (preset === "month") {
    setFrom(`${todayYmd().slice(0, 8)}01`);
    setTo(todayYmd());
    return;
  }

  if (preset === "year") {
    setFrom(`${todayYmd().slice(0, 4)}-01-01`);
    setTo(todayYmd());
  }
}

async function getTabData(
  tab: ReporteTab,
  filters: ReporteFiltros,
  verEmpleados: boolean,
): Promise<ReporteTabData> {
  switch (tab) {
    case "ventas":
      return {
        tab,
        data: await reportesApi.getVentasTab(filters, verEmpleados),
      };
    case "productos":
      return { tab, data: await reportesApi.getProductosTab(filters) };
    case "inventario":
      return { tab, data: await reportesApi.getInventarioTab(filters) };
    case "clientes":
      return { tab, data: await reportesApi.getClientesTab(filters) };
    case "credito":
      return { tab, data: await reportesApi.getCreditoTab(filters) };
    case "apartados":
      return { tab, data: await reportesApi.getApartadosTab(filters) };
    case "financiero":
      return { tab, data: await reportesApi.getFinancieroTab(filters) };
    case "cortes":
      return { tab, data: await reportesApi.getCortesTab(filters) };
    case "cupones":
      return { tab, data: await reportesApi.getCuponesTab(filters) };
    case "exportaciones":
      return { tab, data: await reportesApi.getExportaciones(filters) };
  }
}

export default function AdminReportes() {
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<ReporteTab>("ventas");
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>("30d");
  const [from, setFrom] = useState(addDaysYmd(-29));
  const [to, setTo] = useState(todayYmd());
  const [groupBy, setGroupBy] = useState<ReporteGroupBy>("day");

  const [filtrosTab, setFiltrosTab] = useState<FiltrosTab>({});
  const [opciones, setOpciones] =
    useState<ReporteOpcionesFiltros>(SIN_OPCIONES);

  const [loading, setLoading] = useState(false);
  const [resumen, setResumen] = useState<ReporteResumenGeneral | null>(null);
  const [tabData, setTabData] = useState<ReporteTabData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [exporting, setExporting] = useState<ReporteExportFormato | null>(null);
  const consulta = useRef(0);

  const canViewResumen = canAccess(user, {
    permissions: REPORT_PERMISSIONS.resumen,
  });

  const canViewEmpleados = canAccess(user, {
    permissions: REPORT_PERMISSIONS.empleados,
  });

  const canExportReports = canAccess(user, {
    permissions: REPORT_PERMISSIONS.export,
  });

  const visibleTabs = useMemo(() => {
    return TABS.filter((tab) =>
      canAccess(user, { permissions: tab.permissions }),
    );
  }, [user]);

  const effectiveActiveTab = useMemo<ReporteTab | null>(() => {
    if (visibleTabs.some((tab) => tab.id === activeTab)) {
      return activeTab;
    }

    return visibleTabs[0]?.id ?? null;
  }, [activeTab, visibleTabs]);

  const activeTabLabel =
    visibleTabs.find((tab) => tab.id === effectiveActiveTab)?.label ??
    "Sin acceso";

  const errorPeriodo = errorDePeriodo(from, to);

  const filters = useMemo<ReporteFiltros>(() => {
    const propios = Object.fromEntries(
      (effectiveActiveTab
        ? (FILTROS_POR_TAB[effectiveActiveTab] ?? [])
        : []
      ).map((clave) => [clave, filtrosTab[clave]]),
    );
    return { from, to, groupBy, limit: LIMITE_TABLA, ...propios };
  }, [effectiveActiveTab, filtrosTab, from, groupBy, to]);

  // Si se cambia de pestaña o periodo antes de que responda, la respuesta
  // anterior se descarta.
  const loadTab = useCallback(async () => {
    if (errorPeriodo || !effectiveActiveTab) return;
    const id = ++consulta.current;

    try {
      setLoading(true);
      setError(null);
      const data = await getTabData(
        effectiveActiveTab,
        filters,
        canViewEmpleados,
      );
      if (id === consulta.current) setTabData(data);
    } catch (err) {
      if (id !== consulta.current) return;
      setError(err instanceof Error ? err.message : "Error cargando reportes");
      setTabData(null);
    } finally {
      if (id === consulta.current) setLoading(false);
    }
  }, [canViewEmpleados, effectiveActiveTab, errorPeriodo, filters]);

  const loadResumen = useCallback(async () => {
    if (errorPeriodo || !canViewResumen) return null;
    return reportesApi.getResumen({ from, to, groupBy: "day" });
  }, [canViewResumen, errorPeriodo, from, to]);

  useEffect(() => {
    void loadTab();
  }, [loadTab]);

  useEffect(() => {
    let vigente = true;
    loadResumen()
      .then((data) => vigente && setResumen(data))
      .catch(() => vigente && setResumen(null));
    return () => {
      vigente = false;
    };
  }, [loadResumen]);

  useEffect(() => {
    let vigente = true;
    reportesApi
      .getOpcionesFiltros()
      .then((data) => vigente && setOpciones(data))
      // Sin opciones se puede consultar igual, solo que sin esos filtros.
      .catch(() => undefined);
    return () => {
      vigente = false;
    };
  }, []);

  async function handleActualizar() {
    const [nuevo] = await Promise.all([
      loadResumen().catch(() => null),
      loadTab(),
    ]);
    setResumen(nuevo);
  }

  function handlePeriodChange(preset: PeriodPreset) {
    setPeriodPreset(preset);

    if (preset !== "custom") {
      applyPeriodPreset(preset, setFrom, setTo);
    }
  }

  async function handleExport(formato: ReporteExportFormato) {
    if (!effectiveActiveTab || effectiveActiveTab === "exportaciones") return;

    try {
      setExporting(formato);
      setError(null);
      await reportesApi.exportar(formato, effectiveActiveTab, filters);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error exportando el reporte",
      );
    } finally {
      setExporting(null);
    }
  }

  const summaryCards = useMemo(
    () =>
      [
        {
          title: "Ventas totales",
          value: resumen ? formatMoney(resumen.ventas_totales) : "—",
          helper: "Total vendido en el periodo",
          icon: "VT",
          permissions: REPORT_PERMISSIONS.ventas,
        },
        {
          title: "Ingresos confirmados",
          value: resumen ? formatMoney(resumen.ingresos_confirmados) : "—",
          helper: "Pagos menos reembolsos",
          icon: "IC",
          permissions: REPORT_PERMISSIONS.financiero,
        },
        {
          title: "Ticket promedio",
          value: resumen ? formatMoney(resumen.ticket_promedio) : "—",
          helper: "Promedio por venta",
          icon: "TP",
          permissions: REPORT_PERMISSIONS.ventas,
        },
        {
          title: "Productos vendidos",
          value: resumen ? formatNumber(resumen.productos_vendidos) : "—",
          helper: "Unidades vendidas",
          icon: "PV",
          permissions: REPORT_PERMISSIONS.productos,
        },
        {
          title: "Bajo stock",
          value: resumen ? formatNumber(resumen.productos_bajo_stock) : "—",
          helper: "Variantes por resurtir",
          icon: "BS",
          permissions: REPORT_PERMISSIONS.inventario,
        },
        {
          title: "Cuentas por cobrar",
          value: resumen ? formatMoney(resumen.saldo_deudor_total) : "—",
          helper: "Saldo pendiente de clientes",
          icon: "CC",
          permissions: REPORT_PERMISSIONS.credito,
        },
      ].filter((card) => canAccess(user, { permissions: card.permissions })),
    [resumen, user],
  );

  // También mientras llegan los datos de la pestaña recién elegida.
  const cargando =
    loading || (!error && !errorPeriodo && tabData?.tab !== effectiveActiveTab);

  return (
    <main className={styles.reports}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Reportes</h1>
          <p className={styles.subtitle}>
            Consulta el rendimiento de ventas, inventario, clientes y operación.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleActualizar()}
          disabled={loading || errorPeriodo !== null}
          className={styles.primaryAction}
        >
          {loading ? "Cargando..." : "Actualizar"}
        </button>
      </header>

      <section className={styles.filtersCard}>
        <div className={styles.filterControls}>
          <div className={styles.filterField}>
            <span className={styles.filterLabel}>Periodo</span>

            <div className={styles.periodButtons}>
              {PERIODS.map((period) => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => handlePeriodChange(period.id)}
                  className={`${styles.periodBtn} ${
                    periodPreset === period.id ? styles.periodActive : ""
                  }`}
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>

          <label className={styles.filterField}>
            <span className={styles.filterLabel}>Desde</span>
            <input
              className={styles.input}
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPeriodPreset("custom");
              }}
            />
          </label>

          <label className={styles.filterField}>
            <span className={styles.filterLabel}>Hasta</span>
            <input
              className={styles.input}
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPeriodPreset("custom");
              }}
            />
          </label>

          {effectiveActiveTab === "ventas" ||
          effectiveActiveTab === "clientes" ? (
            <label className={styles.filterField}>
              <span className={styles.filterLabel}>Agrupar</span>
              <select
                className={styles.select}
                value={groupBy}
                onChange={(event) => setGroupBy(parseGroupBy(event.target.value))}
              >
                <option value="day">Día</option>
                <option value="week">Semana</option>
                <option value="month">Mes</option>
              </select>
            </label>
          ) : null}

          {effectiveActiveTab ? (
            <ReporteFiltrosTab
              campos={FILTROS_POR_TAB[effectiveActiveTab] ?? []}
              valores={filtrosTab}
              opciones={opciones}
              onChange={(cambio) =>
                setFiltrosTab((actual) => ({ ...actual, ...cambio }))
              }
            />
          ) : null}
        </div>

        {canExportReports &&
        effectiveActiveTab &&
        effectiveActiveTab !== "exportaciones" ? (
          <div className={styles.exportButtons}>
            <button
              type="button"
              className={styles.exportBtn}
              onClick={() => void handleExport("pdf")}
              disabled={exporting !== null || errorPeriodo !== null}
            >
              {exporting === "pdf" ? "Generando PDF..." : "Exportar PDF"}
            </button>

            <button
              type="button"
              className={styles.exportBtn}
              onClick={() => void handleExport("excel")}
              disabled={exporting !== null || errorPeriodo !== null}
            >
              {exporting === "excel" ? "Generando Excel..." : "Exportar Excel"}
            </button>
          </div>
        ) : null}
      </section>

      {errorPeriodo || error ? (
        <section className={styles.errorBox} role="alert">
          {errorPeriodo ?? error}
        </section>
      ) : null}

      {canViewResumen && summaryCards.length > 0 ? (
        <section className={styles.summaryGrid}>
          {summaryCards.map((card) => (
            <ReporteMetricCard
              key={card.title}
              title={card.title}
              value={card.value}
              helper={card.helper}
              icon={card.icon}
            />
          ))}
        </section>
      ) : null}

      {visibleTabs.length > 0 ? (
        <nav className={styles.tabs}>
          {visibleTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`${styles.tabButton} ${
                effectiveActiveTab === tab.id ? styles.tabActive : ""
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      ) : null}

      {visibleTabs.length === 0 ? (
        <section className={styles.errorBox}>
          No tienes permisos para consultar reportes específicos.
        </section>
      ) : null}

      {effectiveActiveTab ? (
        <section className={styles.contentCard}>
          <header className={styles.contentHeader}>
            <h2 className={styles.contentTitle}>{activeTabLabel}</h2>
          </header>

          <div className={styles.contentBody}>
            {effectiveActiveTab === "ventas" ? (
              <VentasTab
                data={tabData?.tab === "ventas" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "productos" ? (
              <ProductosTab
                data={tabData?.tab === "productos" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "inventario" ? (
              <InventarioTab
                data={tabData?.tab === "inventario" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "clientes" ? (
              <ClientesTab
                data={tabData?.tab === "clientes" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "credito" ? (
              <CreditoTab
                data={tabData?.tab === "credito" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "apartados" ? (
              <ApartadosTab
                data={tabData?.tab === "apartados" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "financiero" ? (
              <FinancieroTab
                data={tabData?.tab === "financiero" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "cortes" ? (
              <CortesTab
                data={tabData?.tab === "cortes" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "cupones" ? (
              <CuponesTab
                data={tabData?.tab === "cupones" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}

            {effectiveActiveTab === "exportaciones" ? (
              <ExportacionesTab
                data={tabData?.tab === "exportaciones" ? tabData.data : null}
                loading={cargando}
              />
            ) : null}
          </div>
        </section>
      ) : null}
    </main>
  );
}