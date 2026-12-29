import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
  MenuItem,
  Paper,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import styles from "../../../styles/AdminSettings.module.css";
import { configuracionService, type ConfigParametro } from "@admin/services/configuracion.service";

type Validacion = {
  min?: number;
  max?: number;
  maxLength?: number;
  allowed?: string[];
  itemType?: string;
};

type Props = {
  titulo: string;
  descripcion: string;
  claves: readonly string[];
  parametros: ConfigParametro[];
  puedeEditar: boolean;
  onGuardado: (guardados: ConfigParametro[]) => void;
};

const ETIQUETAS: Record<string, string> = {
  EFECTIVO: "Efectivo",
  TARJETA_CREDITO: "Tarjeta de crédito",
  TARJETA_DEBITO: "Tarjeta de débito",
  TRANSFERENCIA: "Transferencia",
  CREDITO_TIENDA: "Crédito de tienda",
  SEMANAL: "Semanal",
  QUINCENAL: "Quincenal",
  MENSUAL: "Mensual",
};
const REDES = "tienda.redes_sociales";
const UNIDADES: Record<string, string> = { percent: " (%)", money: " ($)", days: " (días)" };
// Ayudas del catálogo que hablan de columnas o estados internos.
const AYUDAS: Record<string, string> = {
  "apartados.solo_clientes_autorizados": "Solo apartan las clientas con el permiso activado en su ficha.",
  "credito.dias_para_incumplimiento": "Días de atraso, después de la gracia, para marcar el crédito como incumplido.",
  "tienda.redes_sociales": "Enlace que se muestra en la tienda.",
};
const NUMERICOS = ["number", "integer", "percent", "money", "days"];

const reglas = (p: ConfigParametro) => (p.validacion ?? {}) as Validacion;
const esNumero = (p: ConfigParametro) => NUMERICOS.includes(p.tipo);

/** Opciones de una lista: las permitidas o, si son números, el rango. */
function opciones(p: ConfigParametro): (string | number)[] {
  const { allowed, itemType, min = 1, max = 12 } = reglas(p);
  if (itemType === "integer") return Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return allowed ?? [];
}

/** Mensaje para la persona, o null si el valor sirve. */
function error(p: ConfigParametro, valor: unknown): string | null {
  const { min, max } = reglas(p);
  if (esNumero(p)) {
    if (valor === "" || !Number.isFinite(Number(valor))) return "Escribe un número.";
    if (["integer", "days"].includes(p.tipo) && !Number.isInteger(Number(valor))) return "Escribe un número entero.";
    if (Number(valor) < (min ?? 0)) return `El mínimo es ${min ?? 0}.`;
    if (max !== undefined && Number(valor) > max) return `El máximo es ${max}.`;
  }
  if (Array.isArray(valor) && valor.length === 0) return "Elige al menos una opción.";
  if (p.clave === REDES) {
    const { facebook } = valor as { facebook?: string };
    if (facebook && !/^https:\/\/\S+$/.test(facebook)) return "El enlace debe empezar con https://";
  }
  if (p.clave === "tienda.email_contacto" && valor && !/^\S+@\S+\.\S+$/.test(String(valor))) return "Revisa el correo.";
  return null;
}

type CampoProps = {
  parametro: ConfigParametro;
  valor: unknown;
  disabled: boolean;
  onChange: (valor: unknown) => void;
};

function Campo({ parametro: p, valor, disabled, onChange }: CampoProps) {
  const mensaje = error(p, valor);
  const ayuda = mensaje ?? AYUDAS[p.clave] ?? p.descripcion;

  if (p.tipo === "boolean") {
    return (
      <>
        <FormControlLabel
          control={<Switch checked={valor === true} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />}
          label={p.nombre}
        />
        <FormHelperText>{ayuda}</FormHelperText>
      </>
    );
  }

  if (Array.isArray(valor)) {
    const lista = opciones(p);
    return (
      <Box component="fieldset" sx={{ border: 0, p: 0, m: 0 }}>
        <FormLabel component="legend">{p.nombre}</FormLabel>
        <FormGroup row>
          {lista.map((opcion) => (
            <FormControlLabel
              key={opcion}
              label={ETIQUETAS[opcion] ?? opcion}
              control={
                <Checkbox
                  checked={valor.includes(opcion)}
                  disabled={disabled}
                  onChange={(e) =>
                    onChange(lista.filter((o) => (o === opcion ? e.target.checked : valor.includes(o))))
                  }
                />
              }
            />
          ))}
        </FormGroup>
        <FormHelperText error={mensaje !== null}>{ayuda}</FormHelperText>
      </Box>
    );
  }

  if (p.clave === REDES) {
    const redes = (valor ?? {}) as Record<string, unknown>;
    return (
      <TextField
        fullWidth
        type="url"
        label="Página de Facebook"
        value={redes.facebook ?? ""}
        disabled={disabled}
        error={mensaje !== null}
        helperText={ayuda}
        onChange={(e) => {
          const otras = { ...redes };
          delete otras.facebook;
          const facebook = e.target.value.trim();
          onChange(facebook ? { ...otras, facebook } : otras);
        }}
      />
    );
  }

  const permitidos = reglas(p).allowed;
  return (
    <TextField
      fullWidth
      select={Boolean(permitidos)}
      multiline={p.tipo === "text"}
      minRows={p.tipo === "text" ? 2 : undefined}
      type={esNumero(p) ? "number" : "text"}
      label={p.nombre.startsWith("Días") ? p.nombre : `${p.nombre}${UNIDADES[p.tipo] ?? ""}`}
      value={valor ?? ""}
      disabled={disabled}
      error={mensaje !== null}
      helperText={ayuda}
      slotProps={{ htmlInput: { maxLength: reglas(p).maxLength, min: reglas(p).min, max: reglas(p).max } }}
      onChange={(e) => onChange(esNumero(p) && e.target.value !== "" ? Number(e.target.value) : e.target.value)}
    >
      {permitidos?.map((opcion) => (
        <MenuItem key={opcion} value={opcion}>{ETIQUETAS[opcion] ?? opcion}</MenuItem>
      ))}
    </TextField>
  );
}

/** Edita un grupo de parámetros según su tipo y sus límites. Solo guarda lo que cambió. */
export function ParametrosForm({ titulo, descripcion, claves, parametros, puedeEditar, onGuardado }: Props) {
  const [cambios, setCambios] = useState<Record<string, unknown>>({});
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState<{ tipo: "success" | "error"; texto: string } | null>(null);

  const visibles = claves.flatMap((clave) => parametros.find((p) => p.clave === clave) ?? []);
  const valorDe = (p: ConfigParametro) => (p.clave in cambios ? cambios[p.clave] : p.valor);
  const modificados = visibles.filter((p) => JSON.stringify(valorDe(p)) !== JSON.stringify(p.valor));
  const invalido = modificados.some((p) => error(p, valorDe(p)));

  const guardar = async () => {
    setGuardando(true);
    setAviso(null);
    const guardados: ConfigParametro[] = [];
    try {
      for (const p of modificados) {
        guardados.push(await configuracionService.updateParametro(p.clave, valorDe(p)));
      }
      setAviso({ tipo: "success", texto: "Cambios guardados." });
    } catch (err) {
      setAviso({ tipo: "error", texto: err instanceof Error ? err.message : "No se pudieron guardar los cambios." });
    } finally {
      onGuardado(guardados);
      setCambios((prev) =>
        Object.fromEntries(Object.entries(prev).filter(([clave]) => !guardados.some((g) => g.clave === clave))),
      );
      setGuardando(false);
    }
  };

  if (visibles.length === 0) return null;

  return (
    <Paper className={styles.paperPadded} sx={{ mb: 3 }}>
      <Box className={styles.sectionHeader}>
        <Box>
          <Typography variant="h6" className={styles.paperTitlePink}>{titulo}</Typography>
          <Typography variant="body2" color="text.secondary">{descripcion}</Typography>
        </Box>
        {puedeEditar && (
          <Button
            variant="contained"
            className={styles.primaryBtn}
            sx={{ "&.Mui-disabled": { opacity: 0.45, color: "#fff !important", boxShadow: "none !important" } }}
            onClick={() => void guardar()}
            disabled={guardando || invalido || modificados.length === 0}
          >
            {guardando ? "Guardando..." : "Guardar cambios"}
          </Button>
        )}
      </Box>

      {aviso && <Alert severity={aviso.tipo} className={styles.alert} sx={{ mb: 2 }}>{aviso.texto}</Alert>}

      <Grid container spacing={2}>
        {visibles.map((p) => (
          <Grid key={p.clave} size={{ xs: 12, md: p.tipo === "text" ? 12 : 6 }}>
            <Campo
              parametro={p}
              valor={valorDe(p)}
              disabled={!puedeEditar || !p.editable || guardando}
              onChange={(valor) => {
                setAviso(null);
                setCambios((prev) => ({ ...prev, [p.clave]: valor }));
              }}
            />
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
}
