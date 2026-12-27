import { useState } from "react";
import {
  Alert,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
} from "@mui/material";
import {
  proveedoresService,
  type Proveedor,
} from "@admin/services/proveedores.service";
import styles from "../../../styles/CreditDialogs.module.css";

type Props = {
  proveedor: Proveedor | null;
  onClose: () => void;
  onSaved: (proveedor: Proveedor) => void;
};

export default function ProveedorFormDialog({
  proveedor,
  onClose,
  onSaved,
}: Props) {
  const [form, setForm] = useState({
    empresa: proveedor?.empresa ?? "",
    telefono: proveedor?.telefono ?? "",
    nombre_contacto: proveedor?.nombre_contacto ?? "",
    email: proveedor?.email ?? "",
    direccion: proveedor?.direccion ?? "",
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const campo = (nombre: keyof typeof form) => ({
    value: form[nombre],
    onChange: (event: { target: { value: string } }) =>
      setForm((prev) => ({ ...prev, [nombre]: event.target.value })),
    disabled: guardando,
    fullWidth: true,
  });

  const incompleto =
    form.empresa.trim().length < 2 || form.telefono.trim().length < 6;

  async function guardar(event: React.FormEvent) {
    event.preventDefault();
    if (incompleto) return;

    try {
      setGuardando(true);
      setError(null);
      onSaved(
        await proveedoresService.save(proveedor?.id ?? null, {
          empresa: form.empresa.trim(),
          telefono: form.telefono.trim(),
          nombre_contacto: form.nombre_contacto.trim() || null,
          email: form.email.trim() || null,
          direccion: form.direccion.trim() || null,
        }),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el proveedor.",
      );
      setGuardando(false);
    }
  }

  return (
    <Dialog open onClose={guardando ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={(event) => void guardar(event)}>
        <DialogTitle>
          {proveedor ? "Editar proveedor" : "Nuevo proveedor"}
        </DialogTitle>
        <DialogContent className={styles.content}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <TextField label="Empresa" required autoFocus {...campo("empresa")} />
          <TextField label="Teléfono" required type="tel" {...campo("telefono")} />
          <TextField label="Persona de contacto" {...campo("nombre_contacto")} />
          <TextField label="Correo" type="email" {...campo("email")} />
          <TextField label="Dirección" multiline minRows={2} {...campo("direccion")} />
        </DialogContent>
        <DialogActions>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onClose}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className={styles.primaryButton}
            disabled={incompleto || guardando}
          >
            {guardando ? "Guardando..." : "Guardar proveedor"}
          </button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
