import { FormControl, MenuItem, Select, TextField, Typography } from "@mui/material";
import type { MetodoPagoConfig } from "@shared/api/configuracion.api";
import styles from "../../../styles/ApartadoActionModals.module.css";

type Props = {
  metodos: MetodoPagoConfig[];
  metodo: string;
  onMetodoChange: (codigo: string) => void;
  referencia: string;
  onReferenciaChange: (referencia: string) => void;
  disabled?: boolean;
};

/** Forma de pago y, si el método la pide, su referencia. */
export default function CamposPago({
  metodos,
  metodo,
  onMetodoChange,
  referencia,
  onReferenciaChange,
  disabled,
}: Props) {
  const obligatoria = pideReferencia(metodos, metodo);

  return (
    <>
      <FormControl fullWidth>
        <Typography className={styles.fieldLabel}>Forma de pago</Typography>
        <Select
          value={metodo}
          onChange={(event) => onMetodoChange(event.target.value)}
          className={styles.select}
          disabled={disabled}
          inputProps={{ "aria-label": "Forma de pago" }}
        >
          {metodos.map((item) => (
            <MenuItem key={item.codigo} value={item.codigo}>
              {item.nombre}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <div>
        <Typography className={styles.fieldLabel}>
          Referencia{obligatoria ? "" : " (opcional)"}
        </Typography>
        <TextField
          fullWidth
          value={referencia}
          onChange={(event) => onReferenciaChange(event.target.value)}
          placeholder="Folio, autorización o número de operación"
          className={styles.textField}
          disabled={disabled}
          inputProps={{ "aria-label": "Referencia", maxLength: 150 }}
        />
      </div>
    </>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function pideReferencia(metodos: MetodoPagoConfig[], codigo: string) {
  return (
    metodos.find((item) => item.codigo === codigo)?.requiere_referencia === true
  );
}
