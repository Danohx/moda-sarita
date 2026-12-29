import type {
  CuponesTabData,
  ReporteCuponDetalle,
} from "@admin/types/reportes.types";
import {
  formatFecha,
  formatMoney,
  formatNumber,
} from "@admin/utils/reportesFormat";
import styles from "../../../../styles/components/reportes/InventarioTab.module.css";
import TablaPaginada from "./TablaPaginada";

type Props = { data: CuponesTabData | null; loading: boolean };

function Metric({
  label,
  value,
  helper,
}: {
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <article className={styles.metricCard}>
      <p className={styles.metricLabel}>{label}</p>
      <strong className={styles.metricValue}>{value}</strong>
      <span className={styles.metricHelper}>{helper}</span>
    </article>
  );
}

function vigencia({ fecha_inicio, fecha_fin }: ReporteCuponDetalle) {
  if (!fecha_inicio && !fecha_fin) return "Sin límite";
  if (!fecha_fin) return `Desde ${formatFecha(fecha_inicio)}`;
  if (!fecha_inicio) return `Hasta ${formatFecha(fecha_fin)}`;
  return `${formatFecha(fecha_inicio)} al ${formatFecha(fecha_fin)}`;
}

function CuponesTable({ cupones }: { cupones: ReporteCuponDetalle[] }) {
  if (cupones.length === 0) {
    return (
      <div className={styles.emptyState}>
        No se usaron cupones en este periodo.
      </div>
    );
  }

  return (
    <TablaPaginada filas={cupones}>
      {(visibles) => (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Cupón</th>
                <th>Estado</th>
                <th>Vigencia</th>
                <th>Usos</th>
                <th>Clientes</th>
                <th>Descuento</th>
                <th>Ventas</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((cupon) => (
                <tr key={cupon.cupon_id}>
                  <td>
                    <span className={styles.productName}>{cupon.codigo}</span>
                    <span className={styles.productMeta}>{cupon.nombre}</span>
                  </td>
                  <td>
                    <span
                      className={`${styles.badge} ${
                        cupon.activo ? styles.badgeOk : styles.badgeWarning
                      }`}
                    >
                      {cupon.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>{vigencia(cupon)}</td>
                  <td>{formatNumber(cupon.usos)}</td>
                  <td>{formatNumber(cupon.clientes)}</td>
                  <td>{formatMoney(cupon.descuento)}</td>
                  <td className={styles.tableStrong}>
                    {formatMoney(cupon.ventas)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TablaPaginada>
  );
}

export default function CuponesTab({ data, loading }: Props) {
  if (loading)
    return <div className={styles.loadingState}>Cargando cupones...</div>;
  if (!data)
    return (
      <div className={styles.emptyState}>
        No se pudo cargar el reporte de cupones.
      </div>
    );

  const { resumen, detalle } = data;

  return (
    <section className={styles.inventarioTab}>
      <div className={styles.metricsGrid}>
        <Metric
          label="Cupones usados"
          value={formatNumber(resumen.cupones_usados)}
          helper="Códigos distintos"
        />
        <Metric
          label="Ventas con cupón"
          value={formatNumber(resumen.pedidos_con_cupon)}
          helper="Sin contar canceladas"
        />
        <Metric
          label="Descuento otorgado"
          value={formatMoney(resumen.descuento_total)}
          helper="Descuento total de esas ventas"
        />
        <Metric
          label="Total vendido"
          value={formatMoney(resumen.ventas_con_cupon)}
          helper={`${formatMoney(resumen.ticket_promedio)} por venta`}
        />
      </div>

      <article className={styles.card}>
        <header className={styles.cardHeader}>
          <h3 className={styles.cardTitle}>Detalle por cupón</h3>
          <p className={styles.cardSubtitle}>
            Ventas del periodo en las que se aplicó cada código.
          </p>
        </header>
        <div className={styles.cardBody}>
          <CuponesTable cupones={detalle} />
        </div>
      </article>
    </section>
  );
}
