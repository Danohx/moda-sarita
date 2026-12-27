import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, Truck } from "lucide-react";
import AdminBreadcrumbs from "@admin/components/layout/AdminBreadcrumbs";
import ProveedorFormDialog from "@admin/components/components/ProveedorFormDialog";
import {
  proveedoresService,
  type Proveedor,
} from "@admin/services/proveedores.service";
import { useAuth } from "@shared/context/AuthContext";
import { canAccess } from "../../utils/permissions";
import styles from "../../../styles/Proveedores.module.css";

type Filtro = "activos" | "inactivos" | "todos";

const FILTROS: Array<{ valor: Filtro; etiqueta: string }> = [
  { valor: "activos", etiqueta: "Activos" },
  { valor: "inactivos", etiqueta: "Inactivos" },
  { valor: "todos", etiqueta: "Todos" },
];

const porEmpresa = (a: Proveedor, b: Proveedor) =>
  a.empresa.localeCompare(b.empresa, "es");

export default function ProveedoresManager() {
  const { user } = useAuth();
  const puede = (accion: string) =>
    canAccess(user, { permissions: `inventario.proveedores.${accion}` });
  const puedeCrear = puede("create");
  const puedeEditar = puede("update");
  const puedeDesactivar = puede("deactivate");

  const [proveedores, setProveedores] = useState<Proveedor[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("activos");
  // undefined: cerrado; null: proveedor nuevo.
  const [enEdicion, setEnEdicion] = useState<Proveedor | null | undefined>();
  const [cambiandoId, setCambiandoId] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    try {
      setProveedores(await proveedoresService.getList(true));
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los proveedores.",
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return proveedores.filter(
      (p) =>
        (filtro === "todos" || p.activo === (filtro === "activos")) &&
        (!q ||
          [p.empresa, p.nombre_contacto, p.telefono, p.email].some((dato) =>
            dato?.toLowerCase().includes(q),
          )),
    );
  }, [busqueda, filtro, proveedores]);

  const reemplazar = (proveedor: Proveedor) =>
    setProveedores((prev) =>
      [...prev.filter((p) => p.id !== proveedor.id), proveedor].sort(porEmpresa),
    );

  async function cambiarEstado(proveedor: Proveedor) {
    try {
      setCambiandoId(proveedor.id);
      setError(null);
      await proveedoresService.changeStatus(proveedor.id, !proveedor.activo);
      reemplazar({ ...proveedor, activo: !proveedor.activo });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo cambiar el estado.",
      );
    } finally {
      setCambiandoId(null);
    }
  }

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div>
          <AdminBreadcrumbs items={[{ label: "Proveedores" }]} />
          <h1 className={styles.title}>Proveedores</h1>
          <p className={styles.subtitle}>
            Quién surte la mercancía y cómo contactarlo.
          </p>
        </div>
        {puedeCrear ? (
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => setEnEdicion(null)}
          >
            <Plus size={18} /> Nuevo proveedor
          </button>
        ) : null}
      </header>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            aria-label="Buscar proveedor"
            placeholder="Buscar por empresa, contacto, teléfono o correo"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
          />
        </label>
        <div className={styles.filters} role="group" aria-label="Estado">
          {FILTROS.map(({ valor, etiqueta }) => (
            <button
              key={valor}
              type="button"
              aria-pressed={filtro === valor}
              className={filtro === valor ? styles.filterActive : styles.filter}
              onClick={() => setFiltro(valor)}
            >
              {etiqueta}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
      ) : null}

      {cargando ? (
        <div className={styles.state}>Cargando proveedores...</div>
      ) : visibles.length === 0 ? (
        <div className={styles.state}>
          <Truck size={32} aria-hidden="true" />
          {proveedores.length === 0
            ? "Aún no hay proveedores registrados."
            : "Ningún proveedor coincide con la búsqueda."}
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Contacto</th>
                <th>Dirección</th>
                <th>Estado</th>
                <th>
                  <span className={styles.srOnly}>Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.empresa}</strong>
                    {p.nombre_contacto ? <small>{p.nombre_contacto}</small> : null}
                  </td>
                  <td>
                    <a href={`tel:${p.telefono}`}>{p.telefono}</a>
                    {p.email ? <a href={`mailto:${p.email}`}>{p.email}</a> : null}
                  </td>
                  <td>{p.direccion ?? "Sin dirección"}</td>
                  <td>
                    <span className={p.activo ? styles.on : styles.off}>
                      {p.activo ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <div className={styles.actions}>
                      {puedeEditar ? (
                        <button
                          type="button"
                          className={styles.rowBtn}
                          onClick={() => setEnEdicion(p)}
                        >
                          <Pencil size={15} /> Editar
                        </button>
                      ) : null}
                      {puedeDesactivar ? (
                        <button
                          type="button"
                          className={styles.rowBtn}
                          disabled={cambiandoId === p.id}
                          onClick={() => void cambiarEstado(p)}
                        >
                          {p.activo ? "Desactivar" : "Activar"}
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {enEdicion !== undefined ? (
        <ProveedorFormDialog
          proveedor={enEdicion}
          onClose={() => setEnEdicion(undefined)}
          onSaved={(guardado) => {
            reemplazar(guardado);
            setEnEdicion(undefined);
          }}
        />
      ) : null}
    </section>
  );
}
