import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toApiError } from "@shared/api/errors";
import { confirmarSuscripcion, darseDeBaja } from "@shared/api/suscripcion.api";
import styles from "./SubscriptionLinkPage.module.css";

const TEXTOS = {
  confirmar: {
    titulo: "Confirma tu suscripción",
    detalle: "Recibirás novedades y promociones de Moda Sarita. Puedes darte de baja desde cualquier correo.",
    boton: "Confirmar suscripción",
    accion: confirmarSuscripcion,
  },
  baja: {
    titulo: "Dejar de recibir correos",
    detalle: "Si continúas, dejaremos de enviarte promociones. Los avisos de tus pedidos y pagos seguirán llegando.",
    boton: "Darme de baja",
    accion: darseDeBaja,
  },
};

// Pide un clic: algunos correos abren los enlaces por su cuenta para revisarlos.
export function SubscriptionLinkPage({ tipo }: { tipo: keyof typeof TEXTOS }) {
  const { token = "" } = useParams();
  const { titulo, detalle, boton, accion } = TEXTOS[tipo];
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null);

  async function continuar() {
    setEnviando(true);
    try {
      setResultado({ ok: true, texto: await accion(token) });
    } catch (cause) {
      setResultado({ ok: false, texto: toApiError(cause, "No pudimos completar la solicitud.").message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className={`${styles.page} container`}>
      <h1>{titulo}</h1>
      {!resultado?.ok && <p>{detalle}</p>}
      <p role="status" className={resultado?.ok === false ? styles.error : styles.exito}>{resultado?.texto}</p>
      {resultado?.ok ? (
        <Link className={styles.boton} to="/catalogo">Ver el catálogo</Link>
      ) : (
        <button className={styles.boton} type="button" disabled={enviando} onClick={() => void continuar()}>
          {enviando ? "Un momento..." : boton}
        </button>
      )}
    </main>
  );
}
