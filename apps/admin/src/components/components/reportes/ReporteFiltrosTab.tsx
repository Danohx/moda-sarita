import type {
  ReporteFiltros,
  ReporteOpcionesFiltros,
} from "@admin/types/reportes.types";
import styles from "../../../../styles/AdminReports.module.css";

export type FiltrosTab = Pick<
  ReporteFiltros,
  "tipo" | "vendedorId" | "metodo" | "categoriaId" | "proveedorId" | "estado"
>;

type Campo = keyof FiltrosTab;
type Opcion = { id: string | number; nombre: string };

const CANALES: Opcion[] = [
  { id: "PUNTO_VENTA", nombre: "Mostrador" },
  { id: "WEB", nombre: "Tienda en línea" },
  { id: "APARTADO", nombre: "Apartados liquidados" },
];

const METODOS: Opcion[] = [
  { id: "EFECTIVO", nombre: "Efectivo" },
  { id: "TARJETA_DEBITO", nombre: "Tarjeta débito" },
  { id: "TARJETA_CREDITO", nombre: "Tarjeta crédito" },
  { id: "TRANSFERENCIA", nombre: "Transferencia" },
  { id: "MERCADO_PAGO", nombre: "Mercado Pago" },
  { id: "PAYPAL", nombre: "PayPal" },
];

const ESTADOS_APARTADO: Opcion[] = [
  { id: "ACTIVO", nombre: "Activos" },
  { id: "LIQUIDADO", nombre: "Liquidados" },
  { id: "VENCIDO", nombre: "Vencidos" },
  { id: "CANCELADO", nombre: "Cancelados" },
];

type Props = {
  campos: Campo[];
  valores: FiltrosTab;
  opciones: ReporteOpcionesFiltros;
  onChange: (cambio: FiltrosTab) => void;
};

export default function ReporteFiltrosTab({
  campos,
  valores,
  opciones,
  onChange,
}: Props) {
  const definicion: Record<
    Campo,
    { etiqueta: string; todos: string; opciones: Opcion[]; numerico?: boolean }
  > = {
    tipo: { etiqueta: "Canal", todos: "Todos", opciones: CANALES },
    vendedorId: {
      etiqueta: "Empleado",
      todos: "Todos",
      opciones: opciones.vendedores,
    },
    metodo: { etiqueta: "Método de pago", todos: "Todos", opciones: METODOS },
    categoriaId: {
      etiqueta: "Categoría",
      todos: "Todas",
      opciones: opciones.categorias,
      numerico: true,
    },
    proveedorId: {
      etiqueta: "Proveedor",
      todos: "Todos",
      opciones: opciones.proveedores,
      numerico: true,
    },
    estado: { etiqueta: "Estado", todos: "Todos", opciones: ESTADOS_APARTADO },
  };

  return campos
    .filter((campo) => definicion[campo].opciones.length > 0)
    .map((campo) => {
      const { etiqueta, todos, opciones: lista, numerico } = definicion[campo];
      return (
        <label key={campo} className={styles.filterField}>
          <span className={styles.filterLabel}>{etiqueta}</span>
          <select
            className={styles.select}
            value={valores[campo] ?? ""}
            onChange={({ target: { value } }) =>
              onChange({
                [campo]: value ? (numerico ? Number(value) : value) : undefined,
              })
            }
          >
            <option value="">{todos}</option>
            {lista.map((opcion) => (
              <option key={opcion.id} value={opcion.id}>
                {opcion.nombre}
              </option>
            ))}
          </select>
        </label>
      );
    });
}
