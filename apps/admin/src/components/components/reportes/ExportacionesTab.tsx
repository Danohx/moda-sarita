import type { ReporteExportacion } from "@admin/types/reportes.types";
import {
  formatFecha,
  formatFechaHora,
  formatNumber,
} from "@admin/utils/reportesFormat";
import styles from "../../../../styles/components/reportes/InventarioTab.module.css";
import TablaPaginada from "./TablaPaginada";

type Props = { data: ReporteExportacion[] | null; loading: boolean };

export default function ExportacionesTab({ data, loading }: Props) {
  if (loading)
    return <div className={styles.loadingState}>Cargando historial...</div>;
  if (!data)
    return (
      <div className={styles.emptyState}>No se pudo cargar el historial.</div>
    );
  if (data.length === 0)
    return (
      <div className={styles.emptyState}>
        Aún no se ha exportado ningún reporte.
      </div>
    );

  return (
    <TablaPaginada filas={data}>
      {(visibles) => (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Reporte</th>
                <th>Formato</th>
                <th>Periodo</th>
                <th>Usuario</th>
                <th>Registros</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((item) => (
                <tr key={item.id}>
                  <td>{formatFechaHora(item.created_at)}</td>
                  <td className={styles.tableStrong}>
                    {item.tipo_reporte.charAt(0) +
                      item.tipo_reporte.slice(1).toLowerCase()}
                  </td>
                  <td>{item.formato}</td>
                  <td>
                    {item.filtros?.from && item.filtros.to
                      ? `${formatFecha(item.filtros.from)} al ${formatFecha(item.filtros.to)}`
                      : "Sin periodo"}
                  </td>
                  <td>{item.usuario_nombre || "Sin usuario"}</td>
                  <td>{formatNumber(item.total_registros)}</td>
                  <td>
                    <span
                      className={`${styles.badge} ${
                        item.estado === "GENERADO"
                          ? styles.badgeOk
                          : styles.badgeDanger
                      }`}
                    >
                      {item.estado === "GENERADO" ? "Generado" : "Error"}
                    </span>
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
