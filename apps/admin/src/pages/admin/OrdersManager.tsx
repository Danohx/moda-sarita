import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Paper,
  Skeleton,
  Tab,
  Tabs,
  Typography,
  FormControl,
  InputAdornment,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";
import Grid from "@mui/material/Grid";
import {
  AttachMoney,
  Cancel,
  LocalShipping,
  Person,
  Schedule,
  ShoppingBag,
  Visibility,
  Warning,
  Search,
} from "@mui/icons-material";
import styles from "../../../styles/OrdersManager.module.css";
import { useAuth } from "@shared/context/AuthContext";
import { canAccess } from "../../utils/permissions";
import {
  pedidosService,
  type Apartado,
  type ApartadoEstadoFilter,
  type Pagina,
  type Order,
  type OrderStatus,
  type WebEstadoFilter,
} from "@admin/services/pedidos.service";
import type { PedidoDetalleAdmin } from "@shared/api/pedidos.api";
import type { MetodoPagoConfig } from "@shared/api/configuracion.api";
import type { ConfiguracionMostrador } from "@shared/api/ventas.api";
import { configuracionService } from "@admin/services/configuracion.service";
import { ventasService } from "@admin/services/ventas.service";
import OrderDetailModal from "@admin/components/components/OrderDetailModal";
import ApartadoActionsModal, {
  type AccionApartado,
} from "@admin/components/components/ApartadoActionsModal";
import PedidoWebAccionModal, {
  type AccionPedidoWeb,
} from "@admin/components/components/PedidoWebAccionModal";
import { useSearchParams } from "react-router-dom";

function formatMoneda(valor: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(valor);
}

function a11yProps(index: number) {
  return {
    id: `orders-tab-${index}`,
    "aria-controls": `orders-tabpanel-${index}`,
  };
}

type TabPanelProps = {
  value: number;
  index: number;
  children?: React.ReactNode;
};

function TabPanel({ value, index, children }: TabPanelProps) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`orders-tabpanel-${index}`}
      aria-labelledby={`orders-tab-${index}`}
    >
      {value === index ? (
        <Box className={styles.tabPanel}>{children}</Box>
      ) : null}
    </div>
  );
}

function getStatusVariant(status: OrderStatus) {
  switch (status) {
    case "PENDIENTE":
      return styles.statusPending;

    case "PAGADO":
    case "ENVIADO":
      return styles.statusProcessing;

    case "ENTREGADO":
      return styles.statusDone;

    case "CANCELADO":
    case "DEVUELTO":
    default:
      return styles.statusDefault;
  }
}

function getOrderStatusLabel(status: OrderStatus) {
  switch (status) {
    case "PENDIENTE":
      return "Pendiente";
    case "PAGADO":
      return "Pagado";
    case "ENVIADO":
      return "Enviado";
    case "ENTREGADO":
      return "Entregado";
    case "CANCELADO":
      return "Cancelado";
    case "DEVUELTO":
      return "Devuelto";
    default:
      return status;
  }
}

function getApartadoStatusLabel(status: Apartado["estado"]) {
  switch (status) {
    case "ACTIVO":
      return "Activo";
    case "LIQUIDADO":
      return "Liquidado";
    case "CANCELADO":
      return "Cancelado";
    case "VENCIDO":
      return "Vencido";
    default:
      return status;
  }
}

const mensajeDe = (err: unknown, respaldo: string) =>
  err instanceof Error && err.message ? err.message : respaldo;

const SIN_RESULTADOS = { items: [], total: 0 };

function etiquetaVencimiento(apartado: Apartado) {
  const dias = apartado.diasRestantes;
  if (apartado.estado !== "ACTIVO" || dias === null) {
    return `Límite: ${apartado.deadline}`;
  }
  if (dias < 0) return `Venció el ${apartado.deadline}`;
  if (dias === 0) return "Vence hoy";
  if (dias === 1) return "Vence mañana";
  return `Vence: ${apartado.deadline}`;
}

const OrdersManager: React.FC = () => {
  const { user } = useAuth();
  const puede = (...permissions: string[]) => canAccess(user, { permissions });

  const canReadOrders = puede("ventas.pedidos.read", "ventas.apartados.read");
  const canUpdateOrders = puede("ventas.pedidos.update");
  const canCancelOrders = puede("ventas.pedidos.cancel");
  const canAbonar = puede("ventas.apartados.abono", "ventas.pedidos.update");
  const canLiquidar = puede(
    "ventas.apartados.liquidar",
    "ventas.pedidos.update",
  );
  const canCancelarApartado = puede(
    "ventas.apartados.cancel",
    "ventas.pedidos.cancel",
  );

  const [searchParams] = useSearchParams();
  const clienteIdParam = searchParams.get("cliente_id") ?? undefined;
  const tipoParam = searchParams.get("tipo");

  const [tabValue, setTabValue] = useState(tipoParam === "APARTADO" ? 1 : 0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const [orders, setOrders] = useState<Pagina<Order>>(SIN_RESULTADOS);
  const [apartados, setApartados] = useState<Pagina<Apartado>>(SIN_RESULTADOS);

  const [webEstadoFilter, setWebEstadoFilter] =
    useState<WebEstadoFilter>("TODOS");
  const [apartadoEstadoFilter, setApartadoEstadoFilter] =
    useState<ApartadoEstadoFilter>("TODOS");
  const [searchTerm, setSearchTerm] = useState("");

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDetail, setSelectedDetail] =
    useState<PedidoDetalleAdmin | null>(null);
  const [ticketLoading, setTicketLoading] = useState(false);

  const [accionWeb, setAccionWeb] = useState<{
    accion: AccionPedidoWeb;
    pedido: Order;
  } | null>(null);
  const [accionApartado, setAccionApartado] = useState<{
    accion: AccionApartado;
    apartado: Apartado;
  } | null>(null);

  const [metodos, setMetodos] = useState<MetodoPagoConfig[]>([]);
  const [config, setConfig] = useState<
    ConfiguracionMostrador["apartados"] | null
  >(null);

  useEffect(() => {
    Promise.all([
      configuracionService.getMetodosPagoPOS(),
      ventasService.getConfiguracion(),
    ])
      .then(([activos, ajustes]) => {
        setMetodos(activos.filter((metodo) => !metodo.es_credito));
        setConfig(ajustes.apartados);
      })
      .catch((err) =>
        setError(mensajeDe(err, "No se pudieron cargar las formas de pago.")),
      );
  }, []);

  const pedir = useCallback(
    async (offset: number) => {
      const comunes = { q: searchTerm, cliente_id: clienteIdParam, offset };
      if (tabValue === 0) {
        const pagina = await pedidosService.getPedidosWeb({
          ...comunes,
          estado: webEstadoFilter,
        });
        return () =>
          setOrders((prev) => ({
            total: pagina.total,
            items: offset ? [...prev.items, ...pagina.items] : pagina.items,
          }));
      }
      const pagina = await pedidosService.getApartados({
        ...comunes,
        estado: apartadoEstadoFilter,
      });
      return () =>
        setApartados((prev) => ({
          total: pagina.total,
          items: offset ? [...prev.items, ...pagina.items] : pagina.items,
        }));
    },
    [
      apartadoEstadoFilter,
      clienteIdParam,
      searchTerm,
      tabValue,
      webEstadoFilter,
    ],
  );

  useEffect(() => {
    if (!canReadOrders) return;

    // Espera a que se deje de escribir y descarta respuestas atrasadas.
    let vigente = true;
    const espera = window.setTimeout(async () => {
      try {
        setLoading(true);
        const aplicar = await pedir(0);
        if (!vigente) return;
        aplicar();
        setError(null);
      } catch (err) {
        if (vigente)
          setError(mensajeDe(err, "No se pudieron cargar los pedidos."));
      } finally {
        if (vigente) setLoading(false);
      }
    }, 250);

    return () => {
      vigente = false;
      window.clearTimeout(espera);
    };
  }, [canReadOrders, pedir]);

  const recargar = async () => {
    try {
      (await pedir(0))();
    } catch (err) {
      setError(mensajeDe(err, "No se pudieron cargar los pedidos."));
    }
  };

  const cargarMas = async () => {
    try {
      setLoadingMore(true);
      (await pedir(tabValue === 0 ? orders.items.length : apartados.items.length))();
    } catch (err) {
      setError(mensajeDe(err, "No se pudieron cargar más resultados."));
    } finally {
      setLoadingMore(false);
    }
  };

  const handleOpenDetail = async (id: string) => {
    try {
      setDetailOpen(true);
      setDetailLoading(true);
      setSelectedDetail(null);
      setSelectedDetail(await pedidosService.getById(id));
    } catch (err) {
      console.error("Error cargando detalle:", err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCloseDetail = () => {
    setDetailOpen(false);
    setSelectedDetail(null);
  };

  const abrirTicket = async (abrir: () => Promise<void>) => {
    try {
      setTicketLoading(true);
      await abrir();
    } catch (err) {
      setDetailOpen(false);
      setError(mensajeDe(err, "No se pudo abrir el ticket."));
    } finally {
      setTicketLoading(false);
    }
  };

  const lista = tabValue === 0 ? orders : apartados;
  const pie =
    !loading && lista.items.length > 0 ? (
      <Box className={styles.pie}>
        <span>
          Mostrando {lista.items.length} de {lista.total}
        </span>
        {lista.items.length < lista.total ? (
          <Button
            variant="outlined"
            className={styles.viewBtn}
            disabled={loadingMore}
            onClick={() => void cargarMas()}
          >
            {loadingMore ? "Cargando..." : "Cargar más"}
          </Button>
        ) : null}
      </Box>
    ) : null;

  if (!canReadOrders) {
    return (
      <Box className={styles.root}>
        <Typography variant="h4" className={styles.title}>
          Gestión de Pedidos
        </Typography>
        <Paper className={styles.emptyPaper}>
          <Box className={styles.emptyRow}>
            <Warning fontSize="small" />
            <Typography className={styles.emptyText}>
              No tienes permiso para consultar pedidos y apartados.
            </Typography>
          </Box>
        </Paper>
      </Box>
    );
  }

  return (
    <Box className={styles.root}>
      <Typography variant="h4" className={styles.title}>
        Gestión de Pedidos
      </Typography>

      {error ? (
        <Alert severity="error" className={styles.aviso} onClose={() => setError(null)}>
          {error}
        </Alert>
      ) : null}
      {aviso ? (
        <Alert severity="success" className={styles.aviso} onClose={() => setAviso(null)}>
          {aviso}
        </Alert>
      ) : null}

      <Paper className={styles.tabsPaper}>
        <Tabs
          value={tabValue}
          onChange={(_, v: number) => setTabValue(v)}
          className={styles.tabs}
        >
          <Tab
            icon={<ShoppingBag />}
            iconPosition="start"
            label="Pedidos Web"
            className={styles.tab}
            {...a11yProps(0)}
          />
          <Tab
            icon={<Schedule />}
            iconPosition="start"
            label="Apartados Físicos"
            className={styles.tab}
            {...a11yProps(1)}
          />
        </Tabs>
      </Paper>

      <TabPanel value={tabValue} index={0}>
        <Paper className={styles.filtersPaper}>
          <TextField
            fullWidth
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar por folio o cliente"
            className={styles.searchInput}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search className={styles.searchIcon} />
                </InputAdornment>
              ),
            }}
          />

          <FormControl fullWidth className={styles.filterControl}>
            <Select
              value={webEstadoFilter}
              onChange={(event) =>
                setWebEstadoFilter(event.target.value as WebEstadoFilter)
              }
              displayEmpty
            >
              <MenuItem value="TODOS">Todos los estados</MenuItem>
              <MenuItem value="PENDIENTE">Pendiente</MenuItem>
              <MenuItem value="PAGADO">Pagado</MenuItem>
              <MenuItem value="ENVIADO">Enviado</MenuItem>
              <MenuItem value="ENTREGADO">Entregado</MenuItem>
              <MenuItem value="CANCELADO">Cancelado</MenuItem>
              <MenuItem value="DEVUELTO">Devuelto</MenuItem>
            </Select>
          </FormControl>
        </Paper>

        <Grid container spacing={3}>
          {loading ? (
            Array.from({ length: 3 }, (_, idx) => (
              <Grid size={{ xs: 12 }} key={idx}>
                <Card className={styles.orderCard}>
                  <CardContent>
                    <Box className={styles.orderRow}>
                      <Box className={styles.orderLeft}>
                        <Box className={styles.orderTitleRow}>
                          <Skeleton width={160} height={30} />
                          <Skeleton width={100} height={24} />
                        </Box>

                        <Box className={styles.orderCustomerRow}>
                          <Skeleton variant="circular" width={24} height={24} />
                          <Skeleton width={240} />
                        </Box>

                        <Skeleton width={90} />
                      </Box>

                      <Box className={styles.orderRight}>
                        <Skeleton width={140} height={34} />
                        <Skeleton width={120} height={34} />
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))
          ) : orders.items.length > 0 ? (
            orders.items.map((order) => (
              <Grid size={{ xs: 12 }} key={order.id}>
                <Card className={styles.orderCard}>
                  <CardContent>
                    <Box className={styles.orderRow}>
                      <Box className={styles.orderLeft}>
                        <Box className={styles.orderTitleRow}>
                          <Typography
                            variant="h6"
                            className={styles.orderTitle}
                          >
                            Orden {order.orderId}
                          </Typography>

                          <Chip
                            label={getOrderStatusLabel(order.status)}
                            size="small"
                            className={`${styles.statusChip} ${getStatusVariant(order.status)}`}
                          />
                        </Box>

                        <Box className={styles.orderCustomerRow}>
                          <Avatar className={styles.customerAvatar}>
                            <Person className={styles.customerAvatarIcon} />
                          </Avatar>

                          <Typography
                            variant="body2"
                            className={styles.orderCustomerText}
                          >
                            {order.customer}, {order.items}{" "}
                            {order.items === 1 ? "artículo" : "artículos"}
                          </Typography>
                        </Box>

                        <Typography
                          variant="caption"
                          className={styles.orderTime}
                        >
                          {order.time}
                          {order.entrega
                            ? order.entrega === "RECOGER"
                              ? ", recoge en tienda"
                              : ", envío a domicilio"
                            : ""}
                        </Typography>
                        {order.reservaVence ? (
                          <Typography
                            variant="caption"
                            className={styles.reserva}
                          >
                            Sin pago, se cancela solo el {order.reservaVence}
                          </Typography>
                        ) : null}
                      </Box>

                      <Box className={styles.orderRight}>
                        <Box className={styles.orderRightTop}>
                          <Typography
                            variant="h5"
                            className={styles.orderAmount}
                          >
                            {formatMoneda(order.total)}
                          </Typography>

                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Visibility />}
                            className={styles.viewBtn}
                            onClick={() => void handleOpenDetail(order.id)}
                          >
                            Ver detalles
                          </Button>
                        </Box>

                        <Box className={styles.orderActions}>
                          {order.status === "PENDIENTE" && canUpdateOrders && (
                            <Button
                              size="small"
                              variant="contained"
                              className={styles.primaryButton}
                              onClick={() =>
                                setAccionWeb({
                                  accion: "confirmar",
                                  pedido: order,
                                })
                              }
                            >
                              Confirmar pago
                            </Button>
                          )}

                          {order.status === "PENDIENTE" && canCancelOrders && (
                            <Button
                              size="small"
                              variant="outlined"
                              className={styles.dangerButton}
                              onClick={() =>
                                setAccionWeb({
                                  accion: "cancelar",
                                  pedido: order,
                                })
                              }
                            >
                              Cancelar
                            </Button>
                          )}

                          {order.status === "PAGADO" &&
                            order.entrega !== "RECOGER" &&
                            canUpdateOrders && (
                              <Button
                                size="small"
                                variant="contained"
                                className={styles.primaryButton}
                                startIcon={<LocalShipping />}
                                onClick={() =>
                                  setAccionWeb({
                                    accion: "enviar",
                                    pedido: order,
                                  })
                                }
                              >
                                Marcar enviado
                              </Button>
                            )}

                          {(order.status === "ENVIADO" ||
                            (order.status === "PAGADO" &&
                              order.entrega === "RECOGER")) &&
                            canUpdateOrders && (
                              <Button
                                size="small"
                                variant="contained"
                                className={styles.primaryButton}
                                onClick={() =>
                                  setAccionWeb({
                                    accion: "entregar",
                                    pedido: order,
                                  })
                                }
                              >
                                Marcar entregado
                              </Button>
                            )}
                        </Box>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))
          ) : (
            <Grid size={{ xs: 12 }}>
              <Paper className={styles.emptyPaper}>
                <Box className={styles.emptyRow}>
                  <Warning fontSize="small" />
                  <Typography className={styles.emptyText}>
                    Sin pedidos web.
                  </Typography>
                </Box>
                <Typography className={styles.emptyHint}>
                  Cuando existan pedidos web, aquí se listarán automáticamente.
                </Typography>
              </Paper>
            </Grid>
          )}
        </Grid>
        {pie}
      </TabPanel>

      <TabPanel value={tabValue} index={1}>
        <Paper className={styles.filtersPaper}>
          <TextField
            fullWidth
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Buscar por folio o cliente"
            className={styles.searchInput}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search className={styles.searchIcon} />
                </InputAdornment>
              ),
            }}
          />

          <FormControl fullWidth className={styles.filterControl}>
            <Select
              value={apartadoEstadoFilter}
              onChange={(event) =>
                setApartadoEstadoFilter(
                  event.target.value as ApartadoEstadoFilter,
                )
              }
              displayEmpty
            >
              <MenuItem value="TODOS">Todos los apartados</MenuItem>
              <MenuItem value="ACTIVO">Apartados activos</MenuItem>
              <MenuItem value="LIQUIDADO">Apartados liquidados</MenuItem>
              <MenuItem value="CANCELADO">Apartados cancelados</MenuItem>
              <MenuItem value="VENCIDO">Apartados vencidos</MenuItem>
            </Select>
          </FormControl>
        </Paper>

        <Grid container spacing={3}>
          {loading ? (
            Array.from({ length: 6 }, (_, idx) => (
              <Grid size={{ xs: 12, md: 6, lg: 4 }} key={idx}>
                <Card className={styles.apartadoCard}>
                  <CardContent>
                    <Box className={styles.apartadoHeader}>
                      <Box className={styles.apartadoHeaderLeft}>
                        <Skeleton variant="circular" width={40} height={40} />
                        <Box>
                          <Skeleton width={140} />
                          <Skeleton width={90} />
                        </Box>
                      </Box>
                      <Skeleton width={90} height={24} />
                    </Box>

                    <Box className={styles.apartadoStatsBox}>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 4 }}>
                          <Skeleton width="80%" />
                          <Skeleton height={28} />
                        </Grid>
                        <Grid size={{ xs: 4 }}>
                          <Skeleton width="80%" />
                          <Skeleton height={28} />
                        </Grid>
                        <Grid size={{ xs: 4 }}>
                          <Skeleton width="80%" />
                          <Skeleton height={28} />
                        </Grid>
                      </Grid>
                    </Box>

                    <Skeleton width="60%" />
                    <Skeleton height={14} />

                    <Box className={styles.apartadoBtns}>
                      <Skeleton height={40} />
                      <Skeleton height={40} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))
          ) : apartados.items.length > 0 ? (
            apartados.items.map((apartado) => (
              <Grid size={{ xs: 12, md: 6, lg: 4 }} key={apartado.id}>
                <Card className={styles.apartadoCard}>
                  <CardContent>
                    <Box className={styles.apartadoHeader}>
                      <Box className={styles.apartadoHeaderLeft}>
                        <Avatar className={styles.apartadoAvatar}>
                          <Person />
                        </Avatar>

                        <Box className={styles.apartadoHeaderText}>
                          <Typography
                            variant="subtitle1"
                            className={styles.apartadoCustomer}
                          >
                            {apartado.customer}
                          </Typography>
                          <Typography
                            variant="caption"
                            className={styles.apartadoId}
                          >
                            Folio: APT-{apartado.folio}
                          </Typography>
                        </Box>
                      </Box>

                      <Box
                        display="flex"
                        gap={1}
                        flexWrap="wrap"
                        justifyContent="flex-end"
                      >
                        <Chip
                          label={getApartadoStatusLabel(apartado.estado)}
                          size="small"
                          className={`${styles.statusChip} ${
                            apartado.estado === "LIQUIDADO"
                              ? styles.statusDone
                              : apartado.estado === "ACTIVO"
                                ? styles.statusProcessing
                                : styles.statusDefault
                          }`}
                        />

                        <Chip
                          label={etiquetaVencimiento(apartado)}
                          size="small"
                          className={
                            apartado.estado === "ACTIVO" &&
                            apartado.diasRestantes !== null &&
                            apartado.diasRestantes <= (config?.diasAviso ?? 0)
                              ? styles.porVencerChip
                              : styles.deadlineChip
                          }
                        />
                      </Box>
                    </Box>

                    <Box className={styles.apartadoStatsBox}>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 4 }}>
                          <Typography
                            variant="caption"
                            className={styles.statLabel}
                          >
                            Total
                          </Typography>
                          <Typography variant="h6" className={styles.statValue}>
                            {formatMoneda(apartado.total)}
                          </Typography>
                        </Grid>

                        <Grid size={{ xs: 4 }}>
                          <Typography
                            variant="caption"
                            className={styles.statLabel}
                          >
                            Abonado
                          </Typography>
                          <Typography
                            variant="h6"
                            className={`${styles.statValue} ${styles.statGreen}`}
                          >
                            {formatMoneda(apartado.paid)}
                          </Typography>
                        </Grid>

                        <Grid size={{ xs: 4 }}>
                          <Typography
                            variant="caption"
                            className={styles.statLabel}
                          >
                            Resta
                          </Typography>
                          <Typography
                            variant="h6"
                            className={`${styles.statValue} ${styles.statRed}`}
                          >
                            {formatMoneda(apartado.remaining)}
                          </Typography>
                        </Grid>
                      </Grid>
                    </Box>

                    <Box className={styles.progressWrap}>
                      <Box className={styles.progressTopRow}>
                        <Typography
                          variant="caption"
                          className={styles.progressLabel}
                        >
                          Progreso de pago
                        </Typography>
                        <Typography
                          variant="caption"
                          className={styles.progressPercent}
                        >
                          {apartado.progress}%
                        </Typography>
                      </Box>

                      <LinearProgress
                        variant="determinate"
                        value={apartado.progress}
                        className={styles.progress}
                      />
                    </Box>

                    <Box className={styles.apartadoBtns}>
                      <Button
                        fullWidth
                        variant="outlined"
                        startIcon={<Visibility />}
                        className={styles.viewBtn}
                        onClick={() => void handleOpenDetail(apartado.id)}
                      >
                        Ver detalle
                      </Button>

                      {apartado.estado === "ACTIVO" ? (
                        <Box className={styles.apartadoBtnsActions}>
                          {canAbonar &&
                          apartado.remaining > 0 &&
                          config?.permitirAbonos !== false ? (
                            <Button
                              variant="contained"
                              startIcon={<AttachMoney />}
                              className={styles.primaryButton}
                              onClick={() =>
                                setAccionApartado({
                                  accion: "abonar",
                                  apartado,
                                })
                              }
                            >
                              Abonar
                            </Button>
                          ) : null}

                          {canLiquidar ? (
                            <Button
                              variant="contained"
                              className={styles.primaryButton}
                              onClick={() =>
                                setAccionApartado({
                                  accion: "liquidar",
                                  apartado,
                                })
                              }
                            >
                              Liquidar
                            </Button>
                          ) : null}

                          {canCancelarApartado ? (
                            <Button
                              variant="outlined"
                              startIcon={<Cancel />}
                              className={styles.dangerButton}
                              onClick={() =>
                                setAccionApartado({
                                  accion: "cancelar",
                                  apartado,
                                })
                              }
                            >
                              Cancelar
                            </Button>
                          ) : null}
                        </Box>
                      ) : null}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))
          ) : (
            <Grid size={{ xs: 12 }}>
              <Paper className={styles.emptyPaper}>
                <Box className={styles.emptyRow}>
                  <Warning fontSize="small" />
                  <Typography className={styles.emptyText}>
                    Sin apartados físicos.
                  </Typography>
                </Box>
                <Typography className={styles.emptyHint}>
                  Cuando existan apartados, aquí se listarán automáticamente.
                </Typography>
              </Paper>
            </Grid>
          )}
        </Grid>
        {pie}
      </TabPanel>

      <OrderDetailModal
        open={detailOpen}
        onClose={handleCloseDetail}
        loading={detailLoading}
        detail={selectedDetail}
        ticketLoading={ticketLoading}
        onOpenTicketPdf={(id) =>
          void abrirTicket(() => pedidosService.abrirTicketPdf(id))
        }
        onOpenPagoTicketPdf={(pedidoId, pagoId) =>
          void abrirTicket(() =>
            pedidosService.abrirTicketPagoPdf(pedidoId, pagoId),
          )
        }
      />

      {accionWeb ? (
        <PedidoWebAccionModal
          {...accionWeb}
          onClose={() => setAccionWeb(null)}
          onHecho={(texto) => {
            setAccionWeb(null);
            setAviso(texto);
            void recargar();
          }}
        />
      ) : null}

      {accionApartado ? (
        <ApartadoActionsModal
          {...accionApartado}
          metodos={metodos}
          anticipoNoReembolsable={config?.anticipoNoReembolsable ?? true}
          onClose={() => setAccionApartado(null)}
          onHecho={(texto, pagoId) => {
            const { id } = accionApartado.apartado;
            setAccionApartado(null);
            setAviso(texto);
            void recargar();
            if (pagoId) {
              void abrirTicket(() =>
                pedidosService.abrirTicketPagoPdf(id, pagoId),
              );
            }
          }}
        />
      ) : null}
    </Box>
  );
};

export default OrdersManager;
