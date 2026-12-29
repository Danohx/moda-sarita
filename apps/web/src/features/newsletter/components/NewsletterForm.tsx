import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toApiError } from "@shared/api/errors";
import { solicitarSuscripcion } from "@shared/api/suscripcion.api";
import styles from "./NewsletterForm.module.css";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  async function enviar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnviando(true);
    setAviso(null);
    try {
      setAviso({ ok: true, texto: await solicitarSuscripcion(email.trim()) });
      setEmail("");
      setAcepta(false);
    } catch (cause) {
      setAviso({ ok: false, texto: toApiError(cause, "No pudimos registrar tu correo.").message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={enviar}>
      <div>
        <h2>Novedades por correo</h2>
        <p>Entérate de la ropa que llega y de las promociones.</p>
      </div>
      <div className={styles.campos}>
        <div className={styles.fila}>
          <input
            type="email"
            aria-label="Correo electrónico"
            placeholder="tu@correo.com"
            autoComplete="email"
            maxLength={150}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button type="submit" disabled={enviando}>{enviando ? "Enviando..." : "Suscribirme"}</button>
        </div>
        <label className={styles.acepta}>
          <input type="checkbox" required checked={acepta} onChange={(event) => setAcepta(event.target.checked)} />
          <span>
            Acepto recibir correos de Moda Sarita y su <Link to="/privacidad">aviso de privacidad</Link>.
          </span>
        </label>
        <p role="status" className={aviso?.ok === false ? styles.error : styles.exito}>{aviso?.texto}</p>
      </div>
    </form>
  );
}
