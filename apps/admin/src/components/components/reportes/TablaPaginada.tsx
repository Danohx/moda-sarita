import { useState, type ReactNode } from "react";
import styles from "../../../../styles/components/reportes/TablaPaginada.module.css";

const POR_PAGINA = 10;
// Máximo de filas que la API entrega a la pantalla (limit en AdminReports).
const MAX_FILAS = 200;

type Props<T> = {
  filas: T[];
  children: (visibles: T[]) => ReactNode;
};

export default function TablaPaginada<T>({ filas, children }: Props<T>) {
  const [pagina, setPagina] = useState(0);
  const total = Math.max(Math.ceil(filas.length / POR_PAGINA), 1);
  const actual = Math.min(pagina, total - 1);

  return (
    <>
      {children(filas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA))}

      {total > 1 ? (
        <div className={styles.pagination}>
          {filas.length >= MAX_FILAS ? (
            <span className={styles.note}>
              Primeras {MAX_FILAS} filas. Exporta el reporte para verlas todas.
            </span>
          ) : null}

          <button
            type="button"
            className={styles.pageBtn}
            disabled={actual === 0}
            onClick={() => setPagina(actual - 1)}
          >
            Anterior
          </button>

          <span className={styles.pageInfo}>
            {actual + 1} / {total}
          </span>

          <button
            type="button"
            className={styles.pageBtn}
            disabled={actual >= total - 1}
            onClick={() => setPagina(actual + 1)}
          >
            Siguiente
          </button>
        </div>
      ) : null}
    </>
  );
}
