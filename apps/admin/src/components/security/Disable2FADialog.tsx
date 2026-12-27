import { useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from "@mui/material";
import { securityService } from "../../services/security.service";
import styles from "../../../styles/AdminSettings.module.css";

type Props = {
  onClose: () => void;
  onDisabled: () => void | Promise<void>;
};

export function Disable2FADialog({ onClose, onDisabled }: Props) {
  const [contrasena, setContrasena] = useState("");
  const [codigo, setCodigo] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    try {
      await securityService.disable2FA({ contrasena, token: codigo });
      await onDisabled();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo desactivar el 2FA.",
      );
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle className={styles.dialogTitle}>Desactivar 2FA</DialogTitle>

        <DialogContent sx={{ mt: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Tu cuenta quedará protegida solo con la contraseña. Confirma con tu
            contraseña y el código actual de tu aplicación.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <TextField
            fullWidth
            required
            type="password"
            label="Contraseña"
            autoComplete="current-password"
            value={contrasena}
            onChange={(event) => setContrasena(event.target.value)}
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            required
            label="Código 2FA"
            autoComplete="one-time-code"
            value={codigo}
            onChange={(event) =>
              setCodigo(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            inputProps={{ inputMode: "numeric", maxLength: 6 }}
          />
        </DialogContent>

        <DialogActions sx={{ p: 3 }}>
          <Button className={styles.btnGhost} onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            className={styles.primaryBtn}
            disabled={saving || !contrasena || codigo.length !== 6}
          >
            {saving ? "Desactivando..." : "Desactivar 2FA"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
