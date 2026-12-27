import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { authApi } from "@shared/api/auth.api";
import { toApiError } from "@shared/api/errors";
import { useAuth } from "@shared/context/AuthContext";
import { AuthShell } from "@web/features/auth/components/AuthShell";
import styles from "./AuthPage.module.css";

export function MagicVerifyPage() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { restoreSession } = useAuth();
  const [error, setError] = useState("");
  // El enlace solo sirve una vez: evita repetir la petición si el efecto se vuelve a ejecutar.
  const verifiedToken = useRef<string | null>(null);

  useEffect(() => {
    if (verifiedToken.current === token) return;
    verifiedToken.current = token;

    authApi.verifyMagicLink({ token })
      .then(async (response) => {
        if (response.requires2FA && response.tempToken) {
          navigate("/login", { replace: true, state: { tempToken: response.tempToken } });
          return;
        }
        await restoreSession();
        navigate("/mi-cuenta", { replace: true });
      })
      .catch((cause) => setError(toApiError(cause, "El enlace ya no es válido.").message));
  }, [navigate, restoreSession, token]);

  return (
    <AuthShell eyebrow="Acceso seguro" title="Validando tu enlace" description="Este proceso puede tomar unos segundos.">
      {error ? <><div className={`${styles.feedback} ${styles.error}`} role="alert">{error}</div><p className={styles.footerLink}><Link to="/login">Solicitar otro enlace</Link></p></> : <div className={styles.submit}><LoaderCircle size={20} className="spin" />Verificando acceso...</div>}
    </AuthShell>
  );
}
