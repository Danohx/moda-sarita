import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Switch,
  TextField,
} from "@mui/material";
import { Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { zonasEntregaApi } from "@shared/api/zonasEntrega.api";
import type { Punto, ZonaEntrega } from "@shared/utils/zonasEntrega";
import styles from "../../../styles/ZonasEntrega.module.css";

const ZonasMapa = lazy(() => import("./ZonasMapa"));

const dinero = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

type Edicion = { id: string | null; nombre: string; costo: string; activo: boolean };

const mensaje = (causa: unknown, porDefecto: string) =>
  causa instanceof Error ? causa.message : porDefecto;

export function ZonasEntrega({ puedeEditar }: { puedeEditar: boolean }) {
  const [zonas, setZonas] = useState<ZonaEntrega[]>([]);
  const [cargando, setCargando] = useState(true);
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [porEliminar, setPorEliminar] = useState<ZonaEntrega | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    zonasEntregaApi
      .listar()
      .then(({ data }) => setZonas(data))
      .catch((causa) => setError(mensaje(causa, "No se pudieron cargar las zonas.")))
      .finally(() => setCargando(false));
  }, []);

  const visibles = useMemo(
    () => zonas.filter((zona) => zona.id !== edicion?.id),
    [zonas, edicion?.id],
  );
  const hayActivas = zonas.some((zona) => zona.activo);
  const completa =
    !!edicion?.nombre.trim() &&
    edicion.costo.trim() !== "" &&
    Number(edicion.costo) >= 0 &&
    puntos.length >= 3;

  function empezar(zona?: ZonaEntrega) {
    setError(null);
    setPuntos(zona?.poligono ?? []);
    setEdicion({
      id: zona?.id ?? null,
      nombre: zona?.nombre ?? "",
      costo: zona ? String(zona.costo_envio) : "",
      activo: zona?.activo ?? true,
    });
  }

  function terminar() {
    setEdicion(null);
    setPuntos([]);
    setError(null);
  }

  async function ejecutar(accion: () => Promise<unknown>, porDefecto: string) {
    setGuardando(true);
    setError(null);
    try {
      await accion();
      setZonas((await zonasEntregaApi.listar()).data);
      return true;
    } catch (causa) {
      setError(mensaje(causa, porDefecto));
      return false;
    } finally {
      setGuardando(false);
    }
  }

  async function guardar() {
    if (!edicion || !completa) return;
    const payload = {
      nombre: edicion.nombre.trim(),
      costo_envio: Number(edicion.costo),
      poligono: puntos,
      activo: edicion.activo,
    };
    const listo = await ejecutar(
      () =>
        edicion.id
          ? zonasEntregaApi.actualizar(edicion.id, payload)
          : zonasEntregaApi.crear(payload),
      "No se pudo guardar la zona.",
    );
    if (listo) terminar();
  }

  async function eliminar() {
    if (!porEliminar) return;
    await ejecutar(
      () => zonasEntregaApi.eliminar(porEliminar.id),
      "No se pudo eliminar la zona.",
    );
    setPorEliminar(null);
  }

  return (
    <section className={styles.seccion} aria-labelledby="zonas-titulo">
      <div className={styles.encabezado}>
        <div>
          <h3 id="zonas-titulo">Zonas de entrega</h3>
          <p>
            {hayActivas
              ? "Solo se entrega dentro de las zonas activas. Donde se enciman dos, se cobra la más barata."
              : "Sin zonas activas se entrega en cualquier lugar con el costo general."}
          </p>
        </div>
        {puedeEditar && !edicion ? (
          <Button
            variant="outlined"
            startIcon={<Plus size={17} />}
            className={styles.nueva}
            onClick={() => empezar()}
          >
            Nueva zona
          </Button>
        ) : null}
      </div>

      {error ? <Alert severity="error">{error}</Alert> : null}

      <div className={styles.contenido}>
        <Suspense fallback={<div className={styles.mapa} aria-busy="true" />}>
          <ZonasMapa
            className={styles.mapa}
            zonas={visibles}
            borrador={edicion ? puntos : null}
            onBorrador={setPuntos}
          />
        </Suspense>

        {edicion ? (
          <div className={styles.panel}>
            <p className={styles.ayuda} aria-live="polite">
              {puntos.length < 3
                ? `Toca el mapa para marcar el contorno. Llevas ${puntos.length} de 3 puntos como mínimo.`
                : `${puntos.length} puntos. Arrastra cualquiera para ajustar el contorno.`}
            </p>
            <Button
              size="small"
              startIcon={<Undo2 size={16} />}
              className={styles.deshacer}
              disabled={!puntos.length || guardando}
              onClick={() => setPuntos((previos) => previos.slice(0, -1))}
            >
              Quitar último punto
            </Button>
            <TextField
              label="Nombre de la zona"
              value={edicion.nombre}
              onChange={(e) => setEdicion({ ...edicion, nombre: e.target.value })}
              slotProps={{ htmlInput: { maxLength: 80 } }}
              fullWidth
            />
            <TextField
              label="Costo de envío"
              type="number"
              value={edicion.costo}
              onChange={(e) => setEdicion({ ...edicion, costo: e.target.value })}
              slotProps={{ htmlInput: { min: 0, step: 0.01 } }}
              fullWidth
            />
            <FormControlLabel
              control={
                <Switch
                  checked={edicion.activo}
                  onChange={(e) => setEdicion({ ...edicion, activo: e.target.checked })}
                />
              }
              label="Zona activa"
            />
            <div className={styles.acciones}>
              <Button className={styles.cancelar} onClick={terminar} disabled={guardando}>
                Cancelar
              </Button>
              <Button
                variant="contained"
                className={styles.guardar}
                onClick={() => void guardar()}
                disabled={!completa || guardando}
              >
                {guardando ? "Guardando..." : "Guardar zona"}
              </Button>
            </div>
          </div>
        ) : (
          <ul className={styles.lista}>
            {cargando ? <li className={styles.vacio}>Cargando zonas...</li> : null}
            {!cargando && !zonas.length ? (
              <li className={styles.vacio}>Todavía no hay zonas dibujadas.</li>
            ) : null}
            {zonas.map((zona) => (
              <li key={zona.id}>
                <div>
                  <strong>{zona.nombre}</strong>
                  <span>
                    {dinero.format(zona.costo_envio)}
                    {zona.activo ? "" : ", inactiva"}
                  </span>
                </div>
                {puedeEditar ? (
                  <>
                    <button
                      type="button"
                      onClick={() => empezar(zona)}
                      aria-label={`Editar ${zona.nombre}`}
                      title="Editar"
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPorEliminar(zona)}
                      aria-label={`Eliminar ${zona.nombre}`}
                      title="Eliminar"
                    >
                      <Trash2 size={17} />
                    </button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={!!porEliminar} onClose={() => setPorEliminar(null)}>
        <DialogTitle>Eliminar zona</DialogTitle>
        <DialogContent>
          {`Se eliminará "${porEliminar?.nombre ?? ""}". Los pedidos ya hechos no cambian. `}
          {porEliminar?.activo && zonas.filter((zona) => zona.activo).length === 1
            ? "Es la única zona activa: sin ella se entregará en cualquier lugar con el costo general."
            : null}
        </DialogContent>
        <DialogActions>
          <Button className={styles.cancelar} onClick={() => setPorEliminar(null)}>
            Conservar
          </Button>
          <Button color="error" onClick={() => void eliminar()} disabled={guardando}>
            Eliminar zona
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}
