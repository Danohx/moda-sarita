import { useState, type FormEvent } from "react";
import { LoaderCircle, Lock } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { authApi } from "@shared/api/auth.api";
import { toApiError } from "@shared/api/errors";
import { useAuth } from "@shared/context/AuthContext";
import { AuthShell } from "@web/features/auth/components/AuthShell";
import { takeReturnTo } from "@web/features/auth/utils/returnTo";
import styles from "./AuthPage.module.css";

export function VerifyEmailPage() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { restoreSession } = useAuth();
  const [contrasena, setContrasena] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authApi.verifyEmail({ token, contrasena });
      await restoreSession();
      navigate(takeReturnTo(), { replace: true });
    } catch (cause) {
      setError(toApiError(cause, "No se pudo confirmar el correo.").message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell eyebrow="Último paso" title="Confirma tu correo" description="Escribe la contraseña que elegiste al registrarte para activar tu cuenta.">
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="verify-password">Contraseña</label>
          <div className={styles.inputWrap}><Lock size={18} /><input id="verify-password" type="password" autoComplete="current-password" value={contrasena} onChange={(event) => setContrasena(event.target.value)} required /></div>
        </div>
        {error && <div className={`${styles.feedback} ${styles.error}`} role="alert">{error}</div>}
        <button className={styles.submit} type="submit" disabled={loading}>{loading && <LoaderCircle size={18} className="spin" />}Activar cuenta</button>
      </form>
      <p className={styles.footerLink}>¿El enlace caducó? <Link to="/registro">Regístrate de nuevo</Link></p>
    </AuthShell>
  );
}
