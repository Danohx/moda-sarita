import { useEffect, useState, type FormEvent } from "react";
import { Copy } from "lucide-react";
import { configuracionApi, type MetodoPagoConfig } from "@shared/api/configuracion.api";
import { cuentaApi, type CuentaPedidoPago } from "@shared/api/cuenta.api";
import { toApiError } from "@shared/api/errors";
import { useTiendaInfo } from "@web/config/useTiendaInfo";
import { formatDateTime, formatMoney } from "@web/lib/formatters";
import styles from "./PagoTransferencia.module.css";

const SEPARADOR = " · Rastreo ";

type Props = {
  pedidoId: string;
  pago: CuentaPedidoPago;
  fechaLimite?: string | null;
  onAvisado: () => void;
};

function etiqueta(clave: string) {
  const texto = clave.replaceAll("_", " ");
  return clave.toUpperCase() === "CLABE" ? "CLABE" : texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Datos para transferir y aviso de que el depósito ya se hizo. */
export function PagoTransferencia({ pedidoId, pago, fechaLimite, onAvisado }: Props) {
  const { telefono, telefonoHref } = useTiendaInfo();
  const [metodo, setMetodo] = useState<MetodoPagoConfig | null>(null);
  const [cargando, setCargando] = useState(true);
  const [rastreo, setRastreo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState("");

  const [concepto = "", avisado] = (pago.referencia_externa ?? "").split(SEPARADOR);

  useEffect(() => {
    let active = true;
    configuracionApi
      .getMetodosPagoWeb()
      .then(({ data }) => {
        if (active) setMetodo(data.find((item) => item.codigo === "TRANSFERENCIA") ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCargando(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const datos = Object.entries(metodo?.config_publica ?? {}).filter(
    ([, valor]) => ["string", "number"].includes(typeof valor) && valor !== "",
  );

  async function copiar() {
    try {
      await navigator.clipboard.writeText(concepto);
      setCopiado(true);
    } catch {
      setError("No se pudo copiar. Escribe el concepto a mano.");
    }
  }

  async function avisar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnviando(true);
    setError("");
    try {
      await cuentaApi.avisarTransferencia(pedidoId, rastreo.trim());
      setRastreo("");
      onAvisado();
    } catch (cause) {
      setError(toApiError(cause, "No se pudo registrar tu aviso.").message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section className={styles.pago} aria-labelledby="pago-transferencia">
      <h2 id="pago-transferencia">
        {String(pago.concepto).toUpperCase() === "ENGANCHE_CREDITO" ? "Paga tu enganche" : "Paga por transferencia"}
      </h2>

      {metodo?.instrucciones_web && (
        <p className={styles.instrucciones}>{metodo.instrucciones_web}</p>
      )}
      {!cargando && !metodo && (
        <p>
          No pudimos cargar los datos de la cuenta. Llama a la boutique al <a href={telefonoHref}>{telefono}</a>.
        </p>
      )}

      <dl className={styles.datos}>
        {datos.map(([clave, valor]) => (
          <div key={clave}>
            <dt>{etiqueta(clave)}</dt>
            <dd>{String(valor)}</dd>
          </div>
        ))}
        <div>
          <dt>Monto</dt>
          <dd>{formatMoney(pago.monto)}</dd>
        </div>
        {concepto && (
          <div>
            <dt>Concepto</dt>
            <dd className={styles.concepto}>
              {concepto}
              <button className={styles.boton} type="button" onClick={() => void copiar()}>
                <Copy size={16} />
                {copiado ? "Copiado" : "Copiar"}
              </button>
            </dd>
          </div>
        )}
        {fechaLimite && (
          <div>
            <dt>Paga antes del</dt>
            <dd>{formatDateTime(fechaLimite)}</dd>
          </div>
        )}
      </dl>
      {fechaLimite && <p>Tus prendas están apartadas hasta esa fecha. Después, el pedido se cancela.</p>}

      <form className={styles.aviso} onSubmit={avisar}>
        {avisado && (
          <p className={styles.ok} role="status">
            Avisaste tu transferencia con la clave {avisado}. La boutique la revisará y te confirmará por correo.
          </p>
        )}
        <label htmlFor="clave-rastreo">
          {avisado ? "Corregir la clave de rastreo" : "¿Ya transferiste? Escribe la clave de rastreo o el folio"}
        </label>
        <div>
          <input
            id="clave-rastreo"
            value={rastreo}
            onChange={(event) => setRastreo(event.target.value)}
            pattern="[A-Za-z0-9 \-]{4,60}"
            title="De 4 a 60 letras o números"
            maxLength={60}
            autoComplete="off"
            required
          />
          <button className={styles.boton} type="submit" disabled={enviando}>
            {enviando ? "Enviando..." : "Avisar mi pago"}
          </button>
        </div>
      </form>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  );
}
