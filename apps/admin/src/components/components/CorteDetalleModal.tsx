import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  X,
  Wallet,
  Clock3,
  Printer,
  Calculator,
  AlertTriangle,
  CheckCircle2,
  CircleDollarSign,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import styles from "../../../styles/CorteDetalleModal.module.css";
import MovimientosCaja from "./MovimientosCaja";
import { ventasService } from "@admin/services/ventas.service";
import type { CorteCaja } from "@shared/api/ventas.api";

export interface CorteDetalle {
  id: string | number;
  usuario_id: string | number;
  usuario_nombre: string;
  inicio_turno: string;
  fin_turno: string | null;
  total_sistema: number;
  total_real: number | null;
  observaciones: string | null;
}

interface Props {
  corte: CorteDetalle | null;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
}

type Tone = "pending" | "success" | "danger" | "warning";

const CURRENCY_FORMATTER = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

const fmt = (value: number) => CURRENCY_FORMATTER.format(value);

const fmtFechaLarga = (iso: string) =>
  new Date(iso).toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const fmtHora = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
  });

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function getTone(isClosed: boolean, diferencia: number): Tone {
  if (!isClosed) return "pending";
  if (diferencia === 0) return "success";
  return diferencia < 0 ? "danger" : "warning";
}

function getToneLabel(tone: Tone) {
  switch (tone) {
    case "success":
      return "Corte exacto";
    case "danger":
      return "Faltante";
    case "warning":
      return "Sobrante";
    default:
      return "Turno abierto";
  }
}

export default React.memo(function CorteDetalleModal({
  corte,
  onClose,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}: Props) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const corteId = corte?.id;
  const [cargado, setCargado] = useState<CorteCaja | null>(null);
  const detalle = cargado?.id === corteId ? cargado : null;

  useEffect(() => {
    if (corteId === undefined) return;
    let vigente = true;
    ventasService
      .getCorteById(corteId)
      .then((data) => vigente && setCargado(data))
      .catch((err) => console.error("Error cargando el corte:", err));
    return () => {
      vigente = false;
    };
  }, [corteId]);

  const isClosed = Boolean(corte?.fin_turno);
  const totalSistema = Number(
    (isClosed ? corte?.total_sistema : detalle?.resumen?.efectivo_esperado) ?? 0,
  );
  const totalReal = Number(corte?.total_real ?? 0);
  const diferencia = isClosed
    ? Math.round((totalReal - totalSistema) * 100) / 100
    : 0;
  const importe = (valor?: string | number) =>
    detalle ? fmt(Number(valor ?? 0)) : "---";
  const tone = getTone(isClosed, diferencia);
  const toneLabel = getToneLabel(tone);

  const metadata = useMemo(() => {
    if (!corte) return null;

    return {
      fechaLabel: fmtFechaLarga(corte.inicio_turno),
      horaApertura: fmtHora(corte.inicio_turno),
      horaCierre: corte.fin_turno ? fmtHora(corte.fin_turno) : null,
      initials: getInitials(corte.usuario_nombre),
    };
  }, [corte]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const onCloseRef = useRef(onClose);
  const onPrevRef = useRef(onPrev);
  const onNextRef = useRef(onNext);
  const hasPrevRef = useRef(hasPrev);
  const hasNextRef = useRef(hasNext);

  useEffect(() => {
    onCloseRef.current = onClose;
    onPrevRef.current = onPrev;
    onNextRef.current = onNext;
    hasPrevRef.current = hasPrev;
    hasNextRef.current = hasNext;
  });

  useEffect(() => {
    if (!corte) return;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      }
      if (e.key === "ArrowLeft" && hasPrevRef.current) {
        e.preventDefault();
        onPrevRef.current?.();
      }
      if (e.key === "ArrowRight" && hasNextRef.current) {
        e.preventDefault();
        onNextRef.current?.();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [corte]);

  if (!corte || !metadata) return null;

  return (
    <>
      <div
        className={`${styles.overlay} ${styles.overlayVisible}`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`${styles.panel} ${styles.panelVisible}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="corte-detalle-title"
        aria-describedby="corte-detalle-summary"
      >
        <div className={styles.modalHeader}>
          <div className={styles.modalMeta}>
            <span className={styles.modalBadge}>
              <Wallet size={13} /> Corte #{corte.id}
            </span>
            <span className={styles.modalFecha}>{metadata.fechaLabel}</span>
          </div>

          <div className={styles.modalActions}>
            <div className={styles.navGroup}>
              <button
                type="button"
                className={styles.navBtn}
                onClick={onPrev}
                disabled={!hasPrev}
                title="Corte anterior (←)"
                aria-label="Ver corte anterior"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                className={styles.navBtn}
                onClick={onNext}
                disabled={!hasNext}
                title="Corte siguiente (→)"
                aria-label="Ver corte siguiente"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            <button
              type="button"
              className={styles.printBtn}
              title="Imprimir corte"
              onClick={handlePrint}
            >
              <Printer size={14} />
              <span>Imprimir</span>
            </button>

            <button
              ref={closeButtonRef}
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              title="Cerrar (Esc)"
              aria-label="Cerrar detalle del corte"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className={styles.modalBody}>
          <div
            id="corte-detalle-summary"
            className={`${styles.resultBanner} ${styles[`banner_${tone}`]}`}
          >
            <div className={styles.bannerLeft}>
              <div className={`${styles.bannerIcon} ${styles[`icon_${tone}`]}`}>
                {tone === "success" ? (
                  <CheckCircle2 size={20} />
                ) : (
                  <AlertTriangle size={20} />
                )}
              </div>
              <div>
                <span className={styles.bannerLabel}>{toneLabel}</span>
                <strong
                  id="corte-detalle-title"
                  className={styles.bannerAmount}
                >
                  {isClosed ? fmt(diferencia) : "Turno en curso"}
                </strong>
              </div>
            </div>

            <span
              className={`${styles.estadoChip} ${isClosed ? styles.chipClosed : styles.chipOpen}`}
            >
              {isClosed ? "Cerrado" : "Abierto"}
            </span>
          </div>

          <div className={styles.grid}>
            <div className={styles.col}>
              <div className={styles.card}>
                <div className={styles.cardHead}>
                  <div>
                    <p className={styles.eyebrow}>Turno</p>
                    <h3 className={styles.cardTitle}>Horario</h3>
                  </div>
                </div>

                <div className={styles.times}>
                  <div className={styles.timeBlock}>
                    <div className={styles.timeIconWrap}>
                      <Clock3 size={13} />
                    </div>
                    <div>
                      <span>Apertura</span>
                      <strong>{metadata.horaApertura}</strong>
                    </div>
                  </div>

                  <div className={styles.timeLine} />

                  <div className={styles.timeBlock}>
                    <div
                      className={`${styles.timeIconWrap} ${isClosed ? styles.timeIconClosed : styles.timeIconPending}`}
                    >
                      <Clock3 size={13} />
                    </div>
                    <div>
                      <span>{isClosed ? "Cierre" : "En curso"}</span>
                      <strong>{metadata.horaCierre ?? "---"}</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardHead}>
                  <div>
                    <p className={styles.eyebrow}>Responsable</p>
                    <h3 className={styles.cardTitle}>Cajero en turno</h3>
                  </div>
                </div>

                <div className={styles.cajeroRow}>
                  <div className={styles.avatarLg}>{metadata.initials}</div>
                  <div>
                    <strong className={styles.cajeroName}>
                      {corte.usuario_nombre}
                    </strong>
                    <span className={styles.cajeroId}>
                      ID #{corte.usuario_id}
                    </span>
                  </div>
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardHead}>
                  <div>
                    <p className={styles.eyebrow}>Sistema</p>
                    <h3 className={styles.cardTitle}>Esperado en caja</h3>
                  </div>
                </div>

                <div className={styles.bigNumber}>
                  <span>Total esperado</span>
                  <strong>
                    {isClosed || detalle ? fmt(totalSistema) : "---"}
                  </strong>
                </div>

                <div className={styles.rows}>
                  <div className={styles.row}>
                    <span>Fondo inicial</span>
                    <strong>{importe(detalle?.resumen?.fondo_inicial)}</strong>
                  </div>
                  <div className={styles.row}>
                    <span>Cobros en efectivo, menos reembolsos</span>
                    <strong>{importe(detalle?.resumen?.total_efectivo)}</strong>
                  </div>
                  <div className={styles.row}>
                    <span>Otras entradas</span>
                    <strong>{importe(detalle?.movimientos_caja?.entradas)}</strong>
                  </div>
                  <div className={styles.row}>
                    <span>Retiros</span>
                    <strong>
                      {importe(-(detalle?.movimientos_caja?.retiros ?? 0))}
                    </strong>
                  </div>
                </div>
              </div>

              {detalle?.movimientos_caja?.items.length ? (
                <div className={styles.card}>
                  <div className={styles.cardHead}>
                    <h3 className={styles.cardTitle}>Entradas y retiros</h3>
                  </div>
                  <MovimientosCaja
                    movimientos={detalle.movimientos_caja.items}
                    efectivoEsperado={totalSistema}
                    puedeRegistrar={false}
                    onRegistrado={async () => undefined}
                  />
                </div>
              ) : null}
            </div>

            <div className={styles.col}>
              <div className={styles.card}>
                <div className={styles.cardHead}>
                  <div>
                    <p className={styles.eyebrow}>Conteo físico</p>
                    <h3 className={styles.cardTitle}>Lo que había en caja</h3>
                  </div>
                  <div className={styles.cardIcon}>
                    <Calculator size={14} />
                  </div>
                </div>

                <div className={styles.formGrid}>
                  <label className={styles.field}>
                    <span>Total contado</span>
                    <div className={styles.inputShell}>
                      <span>$</span>
                      <input
                        type="number"
                        value={isClosed ? totalReal : ""}
                        readOnly
                        placeholder={isClosed ? "" : "---"}
                      />
                    </div>
                  </label>

                  <label className={`${styles.field} ${styles.fieldFull}`}>
                    <span>Observaciones</span>
                    <textarea
                      value={corte.observaciones ?? ""}
                      readOnly
                      rows={3}
                      placeholder={
                        corte.observaciones
                          ? ""
                          : "Sin observaciones registradas."
                      }
                    />
                  </label>
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardHead}>
                  <div>
                    <p className={styles.eyebrow}>Resultado</p>
                    <h3 className={styles.cardTitle}>Diferencia del corte</h3>
                  </div>
                  <div
                    className={`${styles.cardIcon} ${styles[`cardIcon_${tone}`]}`}
                  >
                    {tone === "success" ? (
                      <CheckCircle2 size={14} />
                    ) : (
                      <AlertTriangle size={14} />
                    )}
                  </div>
                </div>

                <div className={`${styles.diffCard} ${styles[`diff_${tone}`]}`}>
                  <span>{toneLabel}</span>
                  <strong>{isClosed ? fmt(diferencia) : "---"}</strong>
                </div>

                <div className={styles.rows}>
                  <div className={styles.row}>
                    <span>Esperado</span>
                    <strong>{isClosed ? fmt(totalSistema) : "---"}</strong>
                  </div>
                  <div className={styles.row}>
                    <span>Real contado</span>
                    <strong>{isClosed ? fmt(totalReal) : "---"}</strong>
                  </div>
                  <div className={`${styles.row} ${styles.rowHighlight}`}>
                    <span>Diferencia</span>
                    <strong className={styles[`diffText_${tone}`]}>
                      {isClosed ? fmt(diferencia) : "---"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className={styles.card}>
                <div className={styles.cardHead}>
                  <div>
                    <p className={styles.eyebrow}>Acción</p>
                    <h3 className={styles.cardTitle}>
                      {isClosed ? "Turno cerrado" : "Turno activo"}
                    </h3>
                  </div>
                  <div className={styles.cardIcon}>
                    <CircleDollarSign size={14} />
                  </div>
                </div>

                {isClosed ? (
                  <div className={`${styles.diffCard} ${styles.diff_success}`}>
                    <span>Cierre completado</span>
                    <strong>Guardado correctamente</strong>
                  </div>
                ) : (
                  <div className={`${styles.diffCard} ${styles.diff_pending}`}>
                    <span>En progreso</span>
                    <strong>Turno aún no cerrado</strong>
                  </div>
                )}

                <div className={styles.cardActions}>
                  <button
                    type="button"
                    className={styles.printBtnFull}
                    onClick={handlePrint}
                  >
                    <Printer size={14} /> Imprimir corte
                  </button>
                  <button
                    type="button"
                    className={styles.closeModalBtn}
                    onClick={onClose}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
});