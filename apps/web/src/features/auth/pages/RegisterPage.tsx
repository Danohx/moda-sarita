import { useState, type FormEvent } from "react";
import { Eye, EyeOff, LoaderCircle, Lock, Mail, UserRound } from "lucide-react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { authApi } from "@shared/api/auth.api";
import { toApiError } from "@shared/api/errors";
import { useAuth } from "@shared/context/AuthContext";
import { AuthShell } from "@web/features/auth/components/AuthShell";
import { rememberReturnTo, safeReturnTo } from "@web/features/auth/utils/returnTo";
import styles from "./AuthPage.module.css";

const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&.#_-]).{8,}$/;

export function RegisterPage() {
  const [params] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const [form, setForm] = useState({ nombre: "", apellidoPaterno: "", apellidoMaterno: "", correo: "", contrasena: "", confirmar: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [enviadoA, setEnviadoA] = useState("");
  const returnTo = safeReturnTo(params.get("returnTo"));

  if (isAuthenticated) return <Navigate replace to={returnTo} />;

  function updateField(name: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!PASSWORD_RE.test(form.contrasena)) {
      setError("La contraseña debe incluir mayúscula, minúscula, número y carácter especial.");
      return;
    }
    if (form.contrasena !== form.confirmar) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      await authApi.register({
        nombre: form.nombre.trim(),
        apellidoPaterno: form.apellidoPaterno.trim(),
        apellidoMaterno: form.apellidoMaterno.trim() || undefined,
        correo: form.correo.trim(),
        contrasena: form.contrasena,
        aceptaTerminos,
      });
      rememberReturnTo(returnTo);
      setEnviadoA(form.correo.trim());
    } catch (cause) {
      setError(toApiError(cause, "No se pudo crear la cuenta.").message);
    } finally {
      setLoading(false);
    }
  }

  if (enviadoA) {
    return (
      <AuthShell eyebrow="Último paso" title="Confirma tu correo" description={`Enviamos un enlace a ${enviadoA}. Ábrelo y escribe tu contraseña para activar la cuenta.`}>
        <div className={`${styles.feedback} ${styles.success}`} role="status">El enlace caduca en 24 horas. Si no lo ves, revisa la carpeta de correo no deseado.</div>
        <p className={styles.footerLink}>¿No llegó o escribiste mal el correo? <button className={styles.linkButton} type="button" onClick={() => setEnviadoA("")}>Volver al registro</button></p>
      </AuthShell>
    );
  }

  return (
    <AuthShell eyebrow="Nueva clienta" title="Crea tu cuenta" description="Registra tus datos para comprar y dar seguimiento a tus pedidos.">
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.twoColumns}>
          <div className={styles.field}>
            <label htmlFor="register-name">Nombre</label>
            <div className={styles.inputWrap}><UserRound size={18} /><input id="register-name" value={form.nombre} onChange={(event) => updateField("nombre", event.target.value)} required /></div>
          </div>
          <div className={styles.field}>
            <label htmlFor="register-lastname">Apellido paterno</label>
            <div className={styles.inputWrap}><UserRound size={18} /><input id="register-lastname" value={form.apellidoPaterno} onChange={(event) => updateField("apellidoPaterno", event.target.value)} required /></div>
          </div>
        </div>
        <div className={styles.field}>
          <label htmlFor="register-second-lastname">Apellido materno</label>
          <div className={styles.inputWrap}><UserRound size={18} /><input id="register-second-lastname" value={form.apellidoMaterno} onChange={(event) => updateField("apellidoMaterno", event.target.value)} /></div>
        </div>
        <div className={styles.field}>
          <label htmlFor="register-email">Correo electrónico</label>
          <div className={styles.inputWrap}><Mail size={18} /><input id="register-email" type="email" autoComplete="email" value={form.correo} onChange={(event) => updateField("correo", event.target.value)} required /></div>
        </div>
        <div className={styles.twoColumns}>
          <div className={styles.field}>
            <label htmlFor="register-password">Contraseña</label>
            <div className={styles.inputWrap}>
              <Lock size={18} />
              <input id="register-password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.contrasena} onChange={(event) => updateField("contrasena", event.target.value)} required />
              <button className={styles.togglePassword} type="button" onClick={() => setShowPassword((current) => !current)} aria-label="Mostrar u ocultar contraseña">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
          </div>
          <div className={styles.field}>
            <label htmlFor="register-confirm">Confirmar</label>
            <div className={styles.inputWrap}><Lock size={18} /><input id="register-confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.confirmar} onChange={(event) => updateField("confirmar", event.target.value)} required /></div>
          </div>
        </div>
        <p className={styles.passwordHelp}>Mínimo 8 caracteres con mayúscula, minúscula, número y símbolo.</p>
        <label className={styles.checkRow}>
          <input type="checkbox" checked={aceptaTerminos} onChange={(event) => setAceptaTerminos(event.target.checked)} required />
          <span>Acepto el <Link to="/privacidad" target="_blank">aviso de privacidad</Link> y la <Link to="/politica-de-cambios" target="_blank">política de cambios</Link>.</span>
        </label>
        {error && <div className={`${styles.feedback} ${styles.error}`} role="alert">{error}</div>}
        <button className={styles.submit} type="submit" disabled={loading}>{loading && <LoaderCircle size={18} className="spin" />}Crear cuenta</button>
      </form>
      <p className={styles.footerLink}>¿Ya tienes cuenta? <Link to={`/login?returnTo=${encodeURIComponent(returnTo)}`}>Inicia sesión</Link></p>
    </AuthShell>
  );
}
