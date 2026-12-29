import type { DashboardVentaDia } from "@shared/api/dashboard.api";
import {
  formatFecha,
  formatMoney,
  formatNumber,
} from "@admin/utils/reportesFormat";
import styles from "../../../../styles/Dashboard.module.css";

const MAX_BARRAS = 14;
// Con más días, los puntos se enciman y tapan la línea.
const MAX_PUNTOS = 31;

export default function IngresosChart({ data }: { data: DashboardVentaDia[] }) {
  const maxValue = Math.max(...data.map((item) => item.totalIngresos), 1);

  return data.length > MAX_BARRAS ? (
    <LineaIngresos data={data} maxValue={maxValue} />
  ) : (
    <BarrasIngresos data={data} maxValue={maxValue} />
  );
}

function BarrasIngresos({
  data,
  maxValue,
}: {
  data: DashboardVentaDia[];
  maxValue: number;
}) {
  return (
    <div className={styles.salesChart}>
      {data.map((day) => {
        const hasSales = day.totalIngresos > 0;

        const percentage = Math.max(
          (day.totalIngresos / maxValue) * 100,
          hasSales ? 10 : 3,
        );

        return (
          <div
            key={day.fecha}
            className={styles.salesBarItem}
            title={`${formatFecha(day.fecha, true)}: ${formatMoney(
              day.totalIngresos,
            )}`}
          >
            <span className={styles.salesAmount}>
              {day.totalIngresos !== 0 ? formatMoney(day.totalIngresos) : ""}
            </span>

            <div className={styles.salesBarTrack}>
              <div
                className={`${styles.salesBar} ${
                  !hasSales ? styles.salesBarEmpty : ""
                }`}
                style={{ height: `${percentage}%` }}
              />
            </div>

            <span className={styles.salesDate}>
              {formatFecha(day.fecha, true)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function LineaIngresos({
  data,
  maxValue,
}: {
  data: DashboardVentaDia[];
  maxValue: number;
}) {
  const width = 1000;
  const height = 260;
  const paddingLeft = 42;
  const paddingRight = 28;
  const paddingTop = 24;
  const paddingBottom = 42;

  const plotWidth = width - paddingLeft - paddingRight;
  const plotHeight = height - paddingTop - paddingBottom;
  const safeMax = maxValue > 0 ? maxValue : 1;

  const points = data.map((item, index) => {
    const x =
      data.length === 1
        ? paddingLeft + plotWidth / 2
        : paddingLeft + (index / (data.length - 1)) * plotWidth;

    const y =
      paddingTop + plotHeight - (Math.max(item.totalIngresos, 0) / safeMax) * plotHeight;

    return {
      x,
      y,
      value: item.totalIngresos,
      fecha: item.fecha,
    };
  });

  const linePoints = points.map((point) => `${point.x},${point.y}`).join(" ");

  const areaPath =
    points.length > 0
      ? [
          `M ${points[0].x} ${height - paddingBottom}`,
          ...points.map((point) => `L ${point.x} ${point.y}`),
          `L ${points[points.length - 1].x} ${height - paddingBottom}`,
          "Z",
        ].join(" ")
      : "";

  const labelStep = Math.max(1, Math.ceil(data.length / 6));

  const maxPoint = points.reduce(
    (best, current) => (current.value > best.value ? current : best),
    points[0],
  );

  const lastPoint = points[points.length - 1];

  return (
    <div className={styles.compactChartWrap}>
      <svg
        className={styles.lineChart}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Gráfica de ingresos por día del periodo"
      >
        <defs>
          <linearGradient id="dashboardSalesArea" x1="0" x2="0" y1="0" y2="1">
            <stop
              offset="0%"
              stopColor="var(--color-primary-vibrant)"
              stopOpacity="0.20"
            />
            <stop
              offset="100%"
              stopColor="var(--color-primary-vibrant)"
              stopOpacity="0.02"
            />
          </linearGradient>
        </defs>

        {[0, 1, 2, 3].map((line) => {
          const y = paddingTop + (line / 3) * plotHeight;

          return (
            <line
              key={line}
              className={styles.lineChartGrid}
              x1={paddingLeft}
              y1={y}
              x2={width - paddingRight}
              y2={y}
            />
          );
        })}

        <path className={styles.lineChartArea} d={areaPath} />
        <polyline className={styles.lineChartLine} points={linePoints} />

        {points.map((point, index) => {
          const shouldShow =
            points.length <= MAX_PUNTOS &&
            (point.value > 0 || index === 0 || index === points.length - 1);

          if (!shouldShow) return null;

          return (
            <circle
              key={`${point.fecha}-${index}`}
              className={
                point.value > 0
                  ? styles.lineChartPoint
                  : styles.lineChartPointMuted
              }
              cx={point.x}
              cy={point.y}
              r={point.value > 0 ? 5 : 3}
            />
          );
        })}

        {[...new Set([maxPoint, lastPoint])].map((point, index) => {
          if (!point || point.value <= 0) return null;

          return (
            <text
              key={`${point.fecha}-${index}`}
              className={styles.lineChartValueLabel}
              x={point.x}
              y={Math.max(point.y - 12, 14)}
              textAnchor={
                point.x > width - 120
                  ? "end"
                  : point.x < 120
                    ? "start"
                    : "middle"
              }
            >
              {formatMoney(point.value)}
            </text>
          );
        })}

        {points.map((point, index) => {
          const shouldLabel =
            index === 0 ||
            index === points.length - 1 ||
            index % labelStep === 0;

          if (!shouldLabel) return null;

          return (
            <text
              key={`label-${point.fecha}`}
              className={styles.lineChartLabel}
              x={point.x}
              y={height - 12}
              textAnchor={
                index === 0
                  ? "start"
                  : index === points.length - 1
                    ? "end"
                    : "middle"
              }
            >
              {formatFecha(point.fecha, true)}
            </text>
          );
        })}
      </svg>

      <div className={styles.compactChartHint}>
        <span>Ingreso diario</span>
        <strong>
          {formatNumber(data.filter((item) => item.totalIngresos > 0).length)}{" "}
          días con ingresos
        </strong>
      </div>
    </div>
  );
}
