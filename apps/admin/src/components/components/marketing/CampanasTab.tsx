import React, { useCallback, useEffect, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from "@mui/material";
import styles from "../../../../styles/Marketing.module.css";
import {
  contarAudienciaMarketing,
  ejecutarAccionCampana,
  getCampanasMarketing,
  guardarCampanaMarketing,
  type CampanaMarketing,
  type PlantillaEmailMarketing,
  type SegmentoMarketing,
} from "../../../services/marketing.service";
import { formatDate, manana } from "../../../utils/fechasMarketing";

type Props = {
  plantillas: PlantillaEmailMarketing[];
  segmentos: SegmentoMarketing[];
  puedeEditar: boolean;
  puedeEnviar: boolean;
  onExito: (mensaje: string) => void;
  onError: (mensaje: string) => void;
};

type Accion = "enviar" | "programar" | "cancelar" | "continuar";
type Pendiente = { accion: Accion; campana: CampanaMarketing; audiencia: number | null };

const VACIA = { nombre: "", plantilla_id: "", segmento_id: "" };
const ESTADOS: Record<CampanaMarketing["estado"], string> = {
  BORRADOR: "Borrador",
  PROGRAMADA: "Programada",
  ENVIANDO: "Enviando",
  ENVIADA: "Enviada",
  CANCELADA: "Cancelada",
};
const TITULOS: Record<Accion, string> = {
  enviar: "Enviar campaña",
  programar: "Programar campaña",
  cancelar: "Cancelar campaña",
  continuar: "Continuar envío",
};

const texto = (error: unknown) =>
  error instanceof Error ? error.message : "No se pudo completar la acción. Intenta de nuevo.";
const personas = (n: number) => (n === 1 ? "1 persona" : `${n} personas`);
const porcentaje = (parte: number, total: number) => (total ? `${Math.round((parte / total) * 100)} %` : "0 %");

function Metricas({ campana: c, activas }: { campana: CampanaMarketing; activas: boolean }) {
  const datos: [string, string | number][] = [["Enviados", `${c.enviados} de ${c.total}`]];
  if (c.errores) datos.push(["Con error", c.errores]);
  if (c.omitidos) datos.push(["Omitidos", c.omitidos]);
  if (activas) {
    datos.push(
      ["Entregados", c.entregados],
      ["Aperturas", `${c.abiertos} (${porcentaje(c.abiertos, c.entregados)})`],
      ["Clics", `${c.clics} (${porcentaje(c.clics, c.entregados)})`],
      ["Rebotes", c.rebotados],
      ["Quejas", c.quejas],
    );
  }
  return (
    <dl className={styles.metricas}>
      {datos.map(([nombre, valor]) => (
        <div key={nombre}>
          <dt>{nombre}</dt>
          <dd>{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CampanasTab({ plantillas, segmentos, puedeEditar, puedeEnviar, onExito, onError }: Props) {
  const [campanas, setCampanas] = useState<CampanaMarketing[]>([]);
  const [metricasActivas, setMetricasActivas] = useState(true);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [form, setForm] = useState(VACIA);
  const [editando, setEditando] = useState<string | null>(null);
  const [pendiente, setPendiente] = useState<Pendiente | null>(null);
  const [fecha, setFecha] = useState(manana);

  const cargar = useCallback(
    async (offset = 0) => {
      try {
        const r = await getCampanasMarketing(offset);
        setCampanas((prev) => (offset ? [...prev, ...r.campanas] : r.campanas));
        setMetricasActivas(r.metricasActivas);
        setHayMas(r.hayMas);
      } catch (error) {
        onError(texto(error));
      } finally {
        setCargando(false);
      }
    },
    [onError],
  );

  useEffect(() => {
    void cargar();
  }, [cargar]);

  // Mientras algo se envía, el avance se actualiza solo.
  const enviando = campanas.some((c) => c.estado === "ENVIANDO" && !c.ultimo_error);
  useEffect(() => {
    if (!enviando) return;
    const reloj = setInterval(() => void cargar(), 5000);
    return () => clearInterval(reloj);
  }, [enviando, cargar]);

  const disponibles = plantillas.filter((p) => p.activo && p.tipo === "MARKETING");
  const segmentosActivos = segmentos.filter((s) => s.activo);

  const reemplazar = (campana: CampanaMarketing) =>
    setCampanas((prev) =>
      prev.some((c) => c.id === campana.id)
        ? prev.map((c) => (c.id === campana.id ? campana : c))
        : [campana, ...prev],
    );

  async function guardar(event: React.FormEvent) {
    event.preventDefault();
    setOcupado(true);
    try {
      reemplazar(
        await guardarCampanaMarketing(editando, {
          nombre: form.nombre.trim(),
          plantilla_id: form.plantilla_id,
          segmento_id: form.segmento_id || null,
        }),
      );
      onExito("Campaña guardada como borrador.");
      setForm(VACIA);
      setEditando(null);
    } catch (error) {
      onError(texto(error));
    } finally {
      setOcupado(false);
    }
  }

  async function preparar(accion: Accion, campana: CampanaMarketing) {
    setOcupado(true);
    try {
      let audiencia: number | null = null;
      if (accion === "enviar" || accion === "programar") {
        const segmento = segmentos.find((s) => s.id === campana.segmento_id);
        if (campana.segmento_id && !segmento) throw new Error("No tienes acceso al segmento de esta campaña.");
        audiencia = await contarAudienciaMarketing(segmento?.criterios ?? null);
      }
      setPendiente({ accion, campana, audiencia });
    } catch (error) {
      onError(texto(error));
    } finally {
      setOcupado(false);
    }
  }

  async function confirmar() {
    if (!pendiente) return;
    const { accion, campana } = pendiente;
    setOcupado(true);
    try {
      const r = await ejecutarAccionCampana(campana.id, accion, accion === "programar" ? { fecha } : {});
      reemplazar({ ...r.campana, ultimo_error: accion === "continuar" ? null : r.campana.ultimo_error });
      onExito(`${r.mensaje}.`);
    } catch (error) {
      onError(texto(error));
      void cargar();
    } finally {
      setPendiente(null);
      setOcupado(false);
    }
  }

  const sinAudiencia = pendiente?.audiencia === 0;
  const listaVacia = !cargando && campanas.length === 0;

  return (
    <section className={styles.workspace}>
      {puedeEditar && (
        <form className={styles.panel} onSubmit={guardar}>
          <div className={styles.panelHeader}>
            <div>
              <span className={styles.panelEyebrow}>Envío</span>
              <h2>{editando ? "Editar campaña" : "Nueva campaña"}</h2>
            </div>
          </div>
          {disponibles.length === 0 ? (
            <div className={styles.emptyState}>
              <strong>Falta una plantilla</strong>
              <p>Crea y activa una plantilla de tipo Marketing para preparar una campaña.</p>
            </div>
          ) : (
            <>
              <label className={styles.field}>
                <span>Nombre interno</span>
                <input
                  required
                  minLength={3}
                  maxLength={160}
                  value={form.nombre}
                  onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                />
              </label>
              <label className={styles.field}>
                <span>Plantilla</span>
                <select
                  required
                  value={form.plantilla_id}
                  onChange={(e) => setForm((p) => ({ ...p, plantilla_id: e.target.value }))}
                >
                  <option value="">Elige una plantilla</option>
                  {disponibles.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}: {p.asunto}</option>
                  ))}
                </select>
              </label>
              <label className={styles.field}>
                <span>Audiencia</span>
                <select
                  value={form.segmento_id}
                  onChange={(e) => setForm((p) => ({ ...p, segmento_id: e.target.value }))}
                >
                  <option value="">Todas las personas suscritas</option>
                  {segmentosActivos.map((s) => (
                    <option key={s.id} value={s.id}>{s.nombre}</option>
                  ))}
                </select>
              </label>
              <div className={styles.formActions}>
                {editando && (
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => {
                      setEditando(null);
                      setForm(VACIA);
                    }}
                  >
                    Cancelar
                  </button>
                )}
                <button type="submit" disabled={ocupado}>Guardar borrador</button>
              </div>
            </>
          )}
        </form>
      )}

      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <span className={styles.panelEyebrow}>Historial</span>
            <h2>Campañas</h2>
          </div>
        </div>
        {!metricasActivas && campanas.length > 0 && (
          <p className={styles.nota}>
            Las entregas, aperturas y clics aparecerán cuando se configuren los avisos de Resend.
          </p>
        )}
        <div className={styles.list}>
          {listaVacia && (
            <div className={styles.emptyState}>
              <strong>Sin campañas</strong>
              <p>Guarda un borrador, revisa cuántas personas lo recibirán y envíalo.</p>
            </div>
          )}
          {campanas.map((c) => (
            <article className={`${styles.listItem} ${styles.campana}`} key={c.id}>
              <div className={styles.itemMain}>
                <div className={styles.itemTitleRow}>
                  <strong>{c.nombre}</strong>
                  <span className={`${styles.badge} ${styles[`estado${c.estado}`]}`}>{ESTADOS[c.estado]}</span>
                </div>
                <p>{c.asunto}</p>
                <small>
                  {c.segmento_nombre ?? "Todas las personas suscritas"}
                  {c.programada_para && c.estado === "PROGRAMADA" && ` · Sale el ${formatDate(c.programada_para)}`}
                  {c.iniciada_en && ` · Enviada el ${formatDate(c.iniciada_en)}`}
                </small>
                {c.total > 0 && <Metricas campana={c} activas={metricasActivas} />}
                {c.ultimo_error && <p className={styles.aviso}>{c.ultimo_error}</p>}
              </div>
              <div className={styles.rowActions}>
                {puedeEditar && c.estado === "BORRADOR" && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditando(c.id);
                      setForm({ nombre: c.nombre, plantilla_id: c.plantilla_id, segmento_id: c.segmento_id ?? "" });
                    }}
                  >
                    Editar
                  </button>
                )}
                {puedeEnviar && c.estado === "BORRADOR" && (
                  <>
                    <button type="button" disabled={ocupado} onClick={() => void preparar("programar", c)}>Programar</button>
                    <button type="button" disabled={ocupado} className={styles.primaryMini} onClick={() => void preparar("enviar", c)}>Enviar</button>
                  </>
                )}
                {puedeEnviar && (c.estado === "PROGRAMADA" || c.estado === "ENVIANDO") && (
                  <button type="button" disabled={ocupado} onClick={() => void preparar("cancelar", c)}>Cancelar</button>
                )}
                {puedeEnviar && c.estado === "ENVIANDO" && (
                  <button type="button" disabled={ocupado} onClick={() => void preparar("continuar", c)}>Continuar envío</button>
                )}
              </div>
            </article>
          ))}
          {hayMas && (
            <button type="button" className={styles.masButton} onClick={() => void cargar(campanas.length)}>
              Ver campañas anteriores
            </button>
          )}
        </div>
      </div>

      <Dialog open={pendiente !== null} onClose={() => !ocupado && setPendiente(null)} fullWidth maxWidth="xs">
        {pendiente && (
          <>
            <DialogTitle className={styles.dialogoTitulo}>{TITULOS[pendiente.accion]}</DialogTitle>
            <DialogContent>
              <DialogContentText className={styles.dialogoTexto}>
                {sinAudiencia && "Ninguna persona suscrita cumple las reglas de esta campaña."}
                {!sinAudiencia && pendiente.accion === "enviar" &&
                  `«${pendiente.campana.nombre}» llegará a ${personas(pendiente.audiencia ?? 0)}. No se puede deshacer.`}
                {!sinAudiencia && pendiente.accion === "programar" &&
                  `Hoy la recibirían ${personas(pendiente.audiencia ?? 0)}. La lista se vuelve a calcular al enviarla, alrededor de las 10:30 de la mañana.`}
                {pendiente.accion === "cancelar" &&
                  (pendiente.campana.estado === "PROGRAMADA"
                    ? "Volverá a borrador y no se enviará."
                    : "Se detiene lo que falta. Los correos que ya salieron no se pueden recuperar.")}
                {pendiente.accion === "continuar" && `Faltan ${personas(pendiente.campana.pendientes)}. Nadie recibirá el correo dos veces.`}
              </DialogContentText>
              {!sinAudiencia && pendiente.accion === "programar" && (
                <TextField
                  sx={{ mt: 2 }}
                  fullWidth
                  type="date"
                  label="Día de envío"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: manana() } }}
                />
              )}
            </DialogContent>
            <DialogActions>
              <Button className={styles.dialogoVolver} onClick={() => setPendiente(null)} disabled={ocupado}>Volver</Button>
              {!sinAudiencia && (
                <Button
                  variant="contained"
                  className={styles.dialogoConfirmar}
                  onClick={() => void confirmar()}
                  disabled={ocupado || (pendiente.accion === "programar" && !fecha)}
                >
                  {TITULOS[pendiente.accion]}
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </Dialog>
    </section>
  );
}
