import type {
  ProductosTabData,
  ReporteProducto,
  ReporteProductoSinVenta,
} from "@admin/types/reportes.types";
import {
  formatMoney,
  formatNumber,
  formatPercent,
} from "@admin/utils/reportesFormat";
import TablaPaginada from "./TablaPaginada";
import styles from "../../../../styles/components/reportes/ProductosTab.module.css";

type ProductosTabProps = {
  data: ProductosTabData | null;
  loading: boolean;
};

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return "P";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();

  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function ProductImage({
  src,
  alt,
  size = "large",
}: {
  src?: string | null;
  alt: string;
  size?: "small" | "large";
}) {
  const placeholderClass =
    size === "small" ? styles.tablePlaceholder : styles.productPlaceholder;

  const imageClass = size === "small" ? styles.tableThumb : styles.productImage;

  if (!src) {
    return <div className={placeholderClass}>{getInitials(alt)}</div>;
  }

  return <img className={imageClass} src={src} alt={alt} loading="lazy" />;
}

function ProductRankingList({
  title,
  subtitle,
  products,
  emptyText,
}: {
  title: string;
  subtitle: string;
  products: ReporteProducto[];
  emptyText: string;
}) {
  return (
    <article className={styles.card}>
      <header className={styles.cardHeader}>
        <h3 className={styles.cardTitle}>{title}</h3>
        <p className={styles.cardSubtitle}>{subtitle}</p>
      </header>

      <div className={styles.cardBody}>
        {products.length === 0 ? (
          <div className={styles.emptyState}>{emptyText}</div>
        ) : (
          <div className={styles.productList}>
            {products.slice(0, 6).map((product) => (
              <article key={product.producto_id} className={styles.productItem}>
                <ProductImage
                  src={product.imagen_principal}
                  alt={product.producto}
                />

                <div className={styles.productInfo}>
                  <p className={styles.productName}>{product.producto}</p>
                  <span className={styles.productSku}>
                    SKU: {product.sku ?? "Sin SKU"}
                  </span>
                </div>

                <div className={styles.productStats}>
                  <strong className={styles.productMoney}>
                    {formatMoney(product.ingresos)}
                  </strong>
                  <span className={styles.productUnits}>
                    {formatNumber(product.unidades_vendidas)} unidades
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

function ProductoCelda({
  producto,
}: {
  producto: ReporteProducto | ReporteProductoSinVenta;
}) {
  return (
    <div className={styles.tableProduct}>
      <ProductImage
        src={producto.imagen_principal}
        alt={producto.producto}
        size="small"
      />
      <div>
        <span className={styles.tableProductName}>{producto.producto}</span>
        <span className={styles.tableSku}>{producto.sku ?? "Sin SKU"}</span>
      </div>
    </div>
  );
}

function ProductosSinVentasTable({
  products,
}: {
  products: ReporteProductoSinVenta[];
}) {
  if (products.length === 0) {
    return (
      <div className={styles.emptyState}>
        No hay productos sin ventas en este periodo.
      </div>
    );
  }

  return (
    <TablaPaginada filas={products}>
      {(visibles) => (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Stock disponible</th>
                <th>Precio desde</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((product) => (
                <tr key={product.producto_id}>
                  <td>
                    <ProductoCelda producto={product} />
                  </td>
                  <td className={styles.tableStrong}>
                    {formatNumber(product.stock_disponible)}
                  </td>
                  <td>{formatMoney(product.precio_venta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TablaPaginada>
  );
}

function ProductosVendidosTable({ products }: { products: ReporteProducto[] }) {
  if (products.length === 0) {
    return (
      <div className={styles.emptyState}>
        No hay productos vendidos en este periodo.
      </div>
    );
  }

  // La API omite la utilidad a quien no tiene el permiso de ganancias.
  const verUtilidad = products[0].utilidad_estimada !== undefined;

  return (
    <TablaPaginada filas={products}>
      {(visibles) => (
        <div className={styles.tableWrapper}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Unidades</th>
                <th>Ingresos</th>
                <th>Participación</th>
                {verUtilidad ? <th>Utilidad</th> : null}
                {verUtilidad ? <th>Margen</th> : null}
              </tr>
            </thead>
            <tbody>
              {visibles.map((product) => (
                <tr key={product.producto_id}>
                  <td>
                    <ProductoCelda producto={product} />
                  </td>
                  <td>{formatNumber(product.unidades_vendidas)}</td>
                  <td className={styles.tableStrong}>
                    {formatMoney(product.ingresos)}
                  </td>
                  <td>{formatPercent(product.participacion)}</td>
                  {verUtilidad ? (
                    <td>{formatMoney(product.utilidad_estimada)}</td>
                  ) : null}
                  {verUtilidad ? (
                    <td>{formatPercent(product.margen_estimado_porcentaje)}</td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TablaPaginada>
  );
}

export default function ProductosTab({ data, loading }: ProductosTabProps) {
  if (loading) {
    return <div className={styles.loadingState}>Cargando productos...</div>;
  }

  if (!data) {
    return (
      <div className={styles.emptyState}>
        No se pudo cargar la información de productos.
      </div>
    );
  }

  return (
    <section className={styles.productosTab}>
      <div className={styles.gridTop}>
        <ProductRankingList
          title="Productos más vendidos"
          subtitle="Artículos con mayor movimiento en el periodo."
          products={data.masVendidos}
          emptyText="No hay productos vendidos en este periodo."
        />

        <ProductRankingList
          title="Productos menos vendidos"
          subtitle="Artículos con venta, pero con la menor rotación."
          products={data.menosVendidos}
          emptyText="No hay información suficiente para este reporte."
        />
      </div>

      <article className={styles.card}>
        <header className={styles.cardHeader}>
          <h3 className={styles.cardTitle}>Detalle de productos vendidos</h3>
          <p className={styles.cardSubtitle}>
            Ingresos, unidades vendidas y participación por producto.
          </p>
        </header>

        <div className={styles.cardBody}>
          <ProductosVendidosTable products={data.masVendidos} />
        </div>
      </article>

      <article className={styles.card}>
        <header className={styles.cardHeader}>
          <h3 className={styles.cardTitle}>Productos sin ventas</h3>
          <p className={styles.cardSubtitle}>
            Productos activos que no tuvieron ventas en el periodo seleccionado.
          </p>
        </header>

        <div className={styles.cardBody}>
          <ProductosSinVentasTable products={data.sinVentas} />
        </div>
      </article>
    </section>
  );
}