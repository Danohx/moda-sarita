import { useState } from "react";
import type { MetodoPagoConfig } from "@shared/api/configuracion.api";
import type { ConfiguracionMostrador } from "@shared/api/ventas.api";
import { X, Receipt, Calendar, DollarSign, AlertCircle, ChevronRight } from "lucide-react";
import styles from "../../../styles/ModalApartado.module.css";

export type NuevoApartado = {
  anticipo: number;
  metodo_pago: string | null;
  referencia_externa: string | null;
  fecha_limite_apartado: string;
  notas: string | null;
};

interface ModalApartadoProps {
  articulos: number;
  total: number;
  /** La venta tenía cupón o descuento, que no se aplican al apartar. */
  sinDescuentos: boolean;
  clienteNombre?: string;
  config: ConfiguracionMostrador["apartados"];
  metodosPago: MetodoPagoConfig[];
  procesando: boolean;
  error: string | null;
  onApartar: (apartado: NuevoApartado) => void;
  onCerrar: () => void;
}

const DIAS_OPCIONES = [3, 7, 14, 30];
const PORCENTAJES_ANTICIPO = [10, 20, 30, 50];

const aCentavos = (valor: number) => Math.round(valor * 100) / 100;

const CURRENCY_FORMATTER = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const fmt = (v: number) => CURRENCY_FORMATTER.format(v);

export default function ModalApartado({
  articulos,
  total,
  sinDescuentos,
  clienteNombre,
  config,
  metodosPago,
  procesando,
  error,
  onApartar,
  onCerrar,
}: ModalApartadoProps) {
  const minimo = Math.min(
    Math.max(
      config.montoMinimoAnticipo,
      aCentavos((total * config.porcentajeMinimoAnticipo) / 100),
    ),
    total,
  );
  const porcentajes = PORCENTAJES_ANTICIPO.filter(
    (p) => aCentavos((total * p) / 100) >= minimo,
  );
  const diasOpciones = [
    ...new Set([...DIAS_OPCIONES, config.diasLimiteDefault]),
  ].sort((a, b) => a - b);

  const [diasVigencia, setDiasVigencia] = useState(config.diasLimiteDefault);
  const [porcentaje, setPorcentaje] = useState(porcentajes[0] ?? 0);
  const [modoPersonalizado, setModoPersonalizado] = useState(
    porcentajes.length === 0,
  );
  const [anticipoPersonalizado, setAnticipoPersonalizado] = useState(
    porcentajes.length === 0 ? String(minimo) : "",
  );
  const [metodo, setMetodo] = useState(
    (metodosPago.find((m) => m.codigo === "EFECTIVO") ?? metodosPago[0])
      ?.codigo ?? "",
  );
  const [referencia, setReferencia] = useState("");
  const [notas, setNotas] = useState("");

  const anticipo = aCentavos(
    modoPersonalizado
      ? Number(anticipoPersonalizado) || 0
      : (total * porcentaje) / 100,
  );
  const restante = Math.max(0, total - anticipo);

  const fechaVencimiento = new Date();
  fechaVencimiento.setDate(fechaVencimiento.getDate() + diasVigencia);
  const fechaStr = fechaVencimiento.toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const pideReferencia =
    anticipo > 0 &&
    metodosPago.find((m) => m.codigo === metodo)?.requiere_referencia === true;
  const montoValido = anticipo >= minimo && anticipo <= total;
  const puedeApartar =
    montoValido &&
    !procesando &&
    (anticipo === 0 || Boolean(metodo)) &&
    (!pideReferencia || referencia.trim().length > 0);

  const handleApartar = () => {
    if (!puedeApartar) return;
    onApartar({
      anticipo,
      metodo_pago: anticipo > 0 ? metodo : null,
      referencia_externa: pideReferencia ? referencia.trim() : null,
      // en-CA da AAAA-MM-DD en hora local.
      fecha_limite_apartado: fechaVencimiento.toLocaleDateString("en-CA"),
      notas: notas.trim() || null,
    });
  };

  return (
    <div className={styles.overlay} onClick={procesando ? undefined : onCerrar}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.headerIcon}><Receipt size={20} /></div>
          <div>
            <h2 className={styles.titulo}>Crear apartado</h2>
            <p className={styles.subtitulo}>
              {clienteNombre}, {articulos} producto{articulos !== 1 ? "s" : ""}
            </p>
          </div>
          <button className={styles.cerrarBtn} onClick={onCerrar} disabled={procesando} aria-label="Cerrar" type="button">
            <X size={20} />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.totalBanner}>
            <span className={styles.totalLabel}>Total del apartado</span>
            <span className={styles.totalValor}>{fmt(total)}</span>
          </div>
          {sinDescuentos ? (
            <p className={styles.politica}>
              Los cupones y descuentos no se aplican en apartados.
            </p>
          ) : null}

          <div className={styles.seccion}>
            <span className={styles.seccionLabel}>
              Anticipo{minimo > 0 ? ` (mínimo ${fmt(minimo)})` : ""}
            </span>
            <div className={styles.porcentajesGrid}>
              {porcentajes.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`${styles.porcentajeBtn} ${!modoPersonalizado && porcentaje === p ? styles.porcentajeActivo : ""}`}
                  onClick={() => { setPorcentaje(p); setModoPersonalizado(false); }}
                >
                  <span className={styles.porcentajeNum}>{p}%</span>
                  <span className={styles.porcentajeMonto}>{fmt(total * p / 100)}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className={`${styles.personalBtn} ${modoPersonalizado ? styles.personalActivo : ""}`}
              onClick={() => setModoPersonalizado(true)}
            >
              <DollarSign size={14} />
              Monto personalizado
            </button>

            {modoPersonalizado && (
              <div className={styles.inputWrap}>
                <span className={styles.inputPrefix}>$</span>
                <input
                  type="number"
                  className={styles.montoInput}
                  placeholder="0.00"
                  value={anticipoPersonalizado}
                  onChange={(e) => setAnticipoPersonalizado(e.target.value)}
                  autoFocus
                  min={minimo}
                  max={total}
                  step="0.01"
                />
              </div>
            )}
          </div>

          <div className={styles.resumenPago}>
            <div className={styles.resumenPagoRow}>
              <span>Paga hoy</span>
              <span className={styles.resumenPagoValor}>{fmt(anticipo)}</span>
            </div>
            <div className={styles.resumenPagoRow}>
              <span>Resta al recoger</span>
              <span>{fmt(restante)}</span>
            </div>
          </div>

          {anticipo > 0 ? (
            <div className={styles.seccion}>
              <span className={styles.seccionLabel}>Forma de pago</span>
              <div className={styles.diasGrid}>
                {metodosPago.map((m) => (
                  <button
                    key={m.codigo}
                    type="button"
                    aria-pressed={metodo === m.codigo}
                    className={`${styles.diaBtn} ${metodo === m.codigo ? styles.diaActivo : ""}`}
                    onClick={() => setMetodo(m.codigo)}
                  >
                    {m.nombre}
                  </button>
                ))}
              </div>
              {pideReferencia ? (
                <input
                  className={styles.notasInput}
                  aria-label="Referencia del pago"
                  placeholder="Folio, autorización o referencia"
                  value={referencia}
                  onChange={(e) => setReferencia(e.target.value)}
                />
              ) : null}
            </div>
          ) : null}

          <div className={styles.seccion}>
            <span className={styles.seccionLabel}>Vigencia</span>
            <div className={styles.diasGrid}>
              {diasOpciones.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`${styles.diaBtn} ${diasVigencia === d ? styles.diaActivo : ""}`}
                  onClick={() => setDiasVigencia(d)}
                >
                  {d} días
                </button>
              ))}
            </div>
            <div className={styles.fechaInfo}>
              <Calendar size={13} />
              <span>Vence el {fechaStr}</span>
            </div>
          </div>

          <div className={styles.seccion}>
            <span className={styles.seccionLabel}>Notas (opcional)</span>
            <textarea
              className={styles.notasInput}
              placeholder="Ej: Cliente pagará viernes, separar en bodega..."
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              rows={2}
              maxLength={500}
            />
          </div>

          {config.anticipoNoReembolsable && anticipo > 0 ? (
            <p className={styles.politica}>
              Avisa al cliente: el anticipo no se devuelve si cancela.
            </p>
          ) : null}

          {!montoValido || error ? (
            <div className={styles.warningBanner} role="alert">
              <AlertCircle size={15} />
              {montoValido
                ? error
                : anticipo > total
                  ? "El anticipo no puede superar el total."
                  : `El anticipo mínimo es ${fmt(minimo)}.`}
            </div>
          ) : null}
        </div>

        <div className={styles.footer}>
          <button
            className={styles.apartarBtn}
            onClick={handleApartar}
            disabled={!puedeApartar}
            type="button"
          >
            {procesando
              ? "Registrando..."
              : `Confirmar apartado, ${fmt(anticipo)}`}
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
