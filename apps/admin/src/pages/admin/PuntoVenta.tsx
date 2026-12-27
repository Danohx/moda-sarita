import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  User,
  CreditCard,
  Receipt,
  Package,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  X,
} from "lucide-react";
import styles from "../../../styles/PuntoVenta.module.css";
import { useAuth } from "@shared/context/AuthContext";
import { canAccess } from "../../utils/permissions";
import type { Producto } from "@shared/api/productos.api";
import { productosService } from "@admin/services/productos.service";
import { categoriaService } from "@admin/services/categorias.service";
import { variantesService } from "@admin/services/variantes.service";
import { clientesService } from "@admin/services/clientes.service";
import { ventasService } from "@admin/services/ventas.service";
import { inventarioService } from "@admin/services/inventario.service";
import type { ConfiguracionMostrador, CuponPOS } from "@shared/api/ventas.api";
import ModalVariantes from "@admin/components/components/ModalVariantes";
import ModalCliente, {
  type ClientePOS,
} from "@admin/components/components/ModalClientes";
import ModalCheckout, {
  type CreditCheckoutConfig,
} from "@admin/components/components/ModalCheckout";
import ModalApartado, {
  type NuevoApartado,
} from "@admin/components/components/ModalApartado";
import {
  configuracionService,
  type MetodoPagoConfig,
} from "@admin/services/configuracion.service";

interface CategoriaItem {
  id: string | number;
  nombre: string;
  activo?: boolean;
}

interface ProductoItem {
  id: string | number;
  nombre: string;
  sku: string;
  precio_venta: number;
  stock_total: number;
  activo: boolean;
  destacado: boolean;
  categoria: {
    id: string | number;
    nombre: string;
  } | null;
}

interface CarritoItem {
  id: string;
  productoId: string;
  nombre: string;
  precio: number;
  cantidad: number;
  stock: number;
  variante?: string;
}

interface VarianteItem {
  id: string | number;
  producto_id?: string | number;
  sku?: string;
  codigo_barras?: string;
  precio_venta?: number;
  precio_costo?: number;
  stock_fisico?: number;
  stock_apartado?: number;
  stock_minimo?: number;
  stock_disponible?: number;
  activo?: boolean;
  color_id?: string | number | null;
  talla_id?: string | number | null;
  color_nombre?: string | null;
  color_hex?: string | null;
  talla_nombre?: string | null;
  talla_tipo?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface ModalVarianteItem {
  id: string;
  etiqueta: string;
  stock: number;
  precio?: number;
}

interface ModalGrupoVariante {
  nombre: string;
  variantes: ModalVarianteItem[];
}

interface ProductoVariantesModal {
  id: string;
  nombre: string;
  sku?: string;
  precio: number;
  imagen?: string;
  grupos: ModalGrupoVariante[];
}

// ─── Formatter singleton — se crea una sola vez ───────────────────────────────
const CURRENCY_FORMATTER = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});
const formatMoneda = (valor: number) => CURRENCY_FORMATTER.format(valor);
const aCentavos = (valor: number) => Math.round(valor * 100) / 100;
const mensajeDe = (err: unknown, respaldo: string) =>
  err instanceof Error && err.message ? err.message : respaldo;

type Aviso = { texto: string; ticketId?: string | number };

export const POS: React.FC = () => {
  const { user } = useAuth();

  const canUsePOS = canAccess(user, {
    permissions: ["ventas.pedidos.create", "inventario.productos.read"],
    mode: "all",
  });

  const canCreateSales = canAccess(user, {
    permissions: "ventas.pedidos.create",
  });

  const canCreatePayments = canAccess(user, {
    permissions: "ventas.pagos.create",
  });

  const canCreateCredit = canAccess(user, {
    permissions: "credito.create",
  });

  const canReadProducts = canAccess(user, {
    permissions: "inventario.productos.read",
  });

  const canReadCategories = canAccess(user, {
    permissions: "inventario.categorias.read",
  });

  const canReadClients = canAccess(user, {
    permissions: "clientes.clientes.read",
  });

  const canCreateClients = canAccess(user, {
    permissions: "clientes.clientes.create",
  });

  const canReadCashCut = canAccess(user, {
    permissions: "ventas.corte_caja.read",
  });

  const [busqueda, setBusqueda] = useState("");
  const [carrito, setCarrito] = useState<CarritoItem[]>([]);
  const [cliente, setCliente] = useState<ClientePOS | null>(null);
  const [products, setProducts] = useState<ProductoItem[]>([]);
  const [, setCategories] = useState<CategoriaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalVariantesAbierto, setModalVariantesAbierto] = useState(false);
  const [productoModal, setProductoModal] =
    useState<ProductoVariantesModal | null>(null);
  const [variantesActuales, setVariantesActuales] = useState<VarianteItem[]>(
    [],
  );
  const [, setCargandoVariantes] = useState(false);
  const [clientesLista, setClientesLista] = useState<ClientePOS[]>([]);
  const [modalClienteAbierto, setModalClienteAbierto] = useState(false);
  const [cargandoCliente, setCargandoCliente] = useState(false);
  const [modalCheckoutAbierto, setModalCheckoutAbierto] = useState(false);
  const [modalApartadoAbierto, setModalApartadoAbierto] = useState(false);
  const [procesandoPago, setProcesandoPago] = useState(false);
  const [procesandoApartado, setProcesandoApartado] = useState(false);
  const [metodosPagoPOS, setMetodosPagoPOS] = useState<MetodoPagoConfig[]>([]);
  const [metodoPago, setMetodoPago] = useState("");
  const [referenciaExterna, setReferenciaExterna] = useState("");
  // null: el cliente paga exacto.
  const [montoRecibido, setMontoRecibido] = useState<number | null>(null);
  // null: todavía se está consultando.
  const [estadoCaja, setEstadoCaja] = useState<boolean | null>(null);
  const [config, setConfig] = useState<ConfiguracionMostrador | null>(null);
  const [descuentoCapturado, setDescuentoCapturado] = useState(0);
  const [cupon, setCupon] = useState<(CuponPOS & { firma: string }) | null>(
    null,
  );
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [buscandoCodigo, setBuscandoCodigo] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");

  const productosFiltrados = useMemo(() => {
    const productosActivos = products.filter((p) => p.activo);
    const q = busqueda.toLowerCase().trim();
    if (!q) return productosActivos;

    return productosActivos.filter(
      (p) =>
        p.nombre.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.categoria?.nombre?.toLowerCase().includes(q),
    );
  }, [busqueda, products]);

  const productosOrdenados = useMemo(() => {
    return [...productosFiltrados].sort((a, b) => {
      const aSinStock = Number(a.stock_total || 0) <= 0;
      const bSinStock = Number(b.stock_total || 0) <= 0;

      if (aSinStock === bSinStock) {
        return a.nombre.localeCompare(b.nombre, "es");
      }

      return aSinStock ? 1 : -1;
    });
  }, [productosFiltrados]);

  const normalizeProducts = useCallback(
    (data: Producto[], categorias: CategoriaItem[]) => {
      const categoriasMap = new Map(
        categorias.map((categoria) => [String(categoria.id), categoria]),
      );

      return data.map((product) => {
        const categoria = product.categoria_id
          ? categoriasMap.get(String(product.categoria_id))
          : null;

        return {
          id: product.id,
          nombre: product.nombre ?? "Sin nombre",
          sku: product.sku ?? "",
          precio_venta: Number(product.precio_venta ?? 0),
          stock_total: Number(product.stock_total ?? 0),
          activo: Boolean(product.activo),
          destacado: Boolean(product.destacado),
          categoria: categoria
            ? { id: categoria.id, nombre: categoria.nombre }
            : null,
        };
      });
    },
    [],
  );

  const buildCategories = useCallback((items: ProductoItem[]) => {
    return Array.from(
      new Map(
        items
          .filter((p) => p.categoria)
          .map((p) => [
            String(p.categoria!.id),
            { id: p.categoria!.id, nombre: p.categoria!.nombre },
          ]),
      ).values(),
    ).sort((a, b) => a.nombre.localeCompare(b.nombre));
  }, []);

  const loadProducts = useCallback(
    async (isRefresh = false) => {
      if (!canReadProducts) {
        setProducts([]);
        setCategories([]);
        setLoading(false);
        setRefreshing(false);
        setError(
          "No tienes permiso para consultar productos en el punto de venta.",
        );
        return;
      }

      try {
        setError(null);

        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const [productos, categorias] = await Promise.all([
          productosService.getList(),
          canReadCategories
            ? categoriaService.getCategorias()
            : Promise.resolve([]),
        ]);
        const normalizedProducts = normalizeProducts(productos, categorias);
        setProducts(normalizedProducts);
        setCategories(buildCategories(normalizedProducts));
      } catch (err) {
        console.error(err);
        setProducts([]);
        setCategories([]);
        setError("No se pudieron cargar los productos.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [buildCategories, canReadCategories, canReadProducts, normalizeProducts],
  );

  const getStockDisponible = (variante: VarianteItem) =>
    Math.max(
      Number(variante.stock_fisico ?? 0) - Number(variante.stock_apartado ?? 0),
      0,
    );

  const mapVariantesToModal = useCallback(
    (
      producto: ProductoItem,
      variantes: VarianteItem[],
    ): ProductoVariantesModal => {
      const tallasMap = new Map<string, ModalVarianteItem>();
      const coloresMap = new Map<string, ModalVarianteItem>();

      for (const variante of variantes) {
        const stock = getStockDisponible(variante);
        const precio = Number(
          variante.precio_venta ?? producto.precio_venta ?? 0,
        );

        if (variante.talla_id && variante.talla_nombre) {
          const key = String(variante.talla_id);
          const current = tallasMap.get(key);
          if (!current || stock > current.stock)
            tallasMap.set(key, {
              id: key,
              etiqueta: variante.talla_nombre,
              stock,
              precio,
            });
        }

        if (variante.color_id && variante.color_nombre) {
          const key = String(variante.color_id);
          const current = coloresMap.get(key);
          if (!current || stock > current.stock)
            coloresMap.set(key, {
              id: key,
              etiqueta: variante.color_nombre,
              stock,
              precio,
            });
        }
      }

      const grupos: ModalGrupoVariante[] = [];
      if (tallasMap.size > 0)
        grupos.push({
          nombre: "Talla",
          variantes: Array.from(tallasMap.values()),
        });
      if (coloresMap.size > 0)
        grupos.push({
          nombre: "Color",
          variantes: Array.from(coloresMap.values()),
        });

      return {
        id: String(producto.id),
        nombre: producto.nombre,
        sku: producto.sku,
        precio: producto.precio_venta,
        grupos,
      };
    },
    [],
  );

  const handleOpenVariantes = useCallback(
    async (producto: ProductoItem) => {
      if (!canCreateSales || !canReadProducts) {
        setError("No tienes permiso para agregar productos a una venta.");
        return;
      }

      try {
        setCargandoVariantes(true);
        setError(null);

        const response = await variantesService.getByProductoId(producto.id);
        const variantes = Array.isArray(response) ? response : [];
        const variantesActivas = variantes.filter((v) => v.activo !== false);

        if (variantesActivas.length === 0) {
          setError(`${producto.nombre} no tiene variantes activas.`);
          return;
        }

        setVariantesActuales(variantesActivas as VarianteItem[]);
        setProductoModal(
          mapVariantesToModal(producto, variantesActivas as VarianteItem[]),
        );
        setModalVariantesAbierto(true);
      } catch (err) {
        console.error(err);
        setError("No se pudieron cargar las variantes del producto.");
      } finally {
        setCargandoVariantes(false);
      }
    },
    [canCreateSales, canReadProducts, mapVariantesToModal],
  );

  const agregarAlCarrito = useCallback((nuevo: CarritoItem) => {
    setAviso(null);
    setCarrito((prev) => {
      const existente = prev.find((item) => item.id === nuevo.id);
      if (!existente) {
        return [
          ...prev,
          { ...nuevo, cantidad: Math.min(nuevo.cantidad, nuevo.stock) },
        ];
      }
      return prev.map((item) =>
        item.id === nuevo.id
          ? {
              ...item,
              stock: nuevo.stock,
              cantidad: Math.min(item.cantidad + nuevo.cantidad, nuevo.stock),
            }
          : item,
      );
    });
  }, []);

  // El lector de código de barras escribe el código y manda Enter.
  const handleBuscarCodigo = async () => {
    const codigo = busqueda.trim();
    if (!codigo || buscandoCodigo || !canCreateSales) return;

    try {
      setBuscandoCodigo(true);
      setError(null);

      const { items } = await inventarioService.getExistencias({ q: codigo });
      const variante = items.find((item) =>
        [item.codigo_barras, item.sku].some(
          (valor) => valor?.toLowerCase() === codigo.toLowerCase(),
        ),
      );

      if (!variante) {
        if (productosFiltrados.length === 1) {
          await handleOpenVariantes(productosFiltrados[0]);
        } else if (productosFiltrados.length === 0) {
          setError(`No hay ningún producto con el código ${codigo}.`);
        }
        return;
      }

      const stock = Number(variante.stock_disponible ?? 0);
      if (variante.activo === false || stock <= 0) {
        setError(`${variante.producto_nombre} no tiene stock disponible.`);
        return;
      }

      const id = String(variante.variante_id);
      const enCarrito = carrito.find((item) => item.id === id)?.cantidad ?? 0;
      if (enCarrito >= stock) {
        setError(
          `Ya agregaste las ${stock} piezas disponibles de ${variante.producto_nombre}.`,
        );
        return;
      }

      agregarAlCarrito({
        id,
        productoId: String(variante.producto_id),
        nombre: variante.producto_nombre,
        precio: Number(variante.precio_venta ?? 0),
        cantidad: 1,
        stock,
        variante:
          [variante.talla_nombre, variante.color_nombre]
            .filter(Boolean)
            .join(" / ") || "Variante base",
      });
      setBusqueda("");
    } catch (err) {
      setError(mensajeDe(err, "No se pudo buscar el código."));
    } finally {
      setBuscandoCodigo(false);
    }
  };

  const handleAgregarVariante = useCallback(
    (
      productoId: string,
      variantesSeleccionadas: Record<string, string>,
      cantidad: number,
    ) => {
      if (!canCreateSales) {
        setError("No tienes permiso para modificar el carrito de venta.");
        return;
      }

      const tallaId = variantesSeleccionadas.Talla
        ? Number(variantesSeleccionadas.Talla)
        : null;
      const colorId = variantesSeleccionadas.Color
        ? Number(variantesSeleccionadas.Color)
        : null;

      const variante = variantesActuales.find((item) => {
        const tallaOk =
          tallaId === null || Number(item.talla_id ?? 0) === tallaId;
        const colorOk =
          colorId === null || Number(item.color_id ?? 0) === colorId;
        return tallaOk && colorOk;
      });

      if (!variante) {
        setError(
          "No se encontró una variante válida para la combinación seleccionada.",
        );
        return;
      }

      const stockDisponible = getStockDisponible(variante);
      if (stockDisponible <= 0) {
        setError("La variante seleccionada no tiene stock disponible.");
        return;
      }

      const varianteNombre = [variante.talla_nombre, variante.color_nombre]
        .filter(Boolean)
        .join(" / ");
      const precioFinal = Number(
        variante.precio_venta ?? productoModal?.precio ?? 0,
      );

      agregarAlCarrito({
        id: String(variante.id),
        productoId,
        nombre: productoModal?.nombre ?? "Producto",
        precio: precioFinal,
        cantidad,
        stock: stockDisponible,
        variante: varianteNombre || "Variante base",
      });

      setModalVariantesAbierto(false);
      setProductoModal(null);
      setVariantesActuales([]);
    },
    [agregarAlCarrito, canCreateSales, productoModal, variantesActuales],
  );

  const loadClientes = useCallback(async () => {
    if (!canReadClients) {
      setClientesLista([]);
      return;
    }

    try {
      const data = await clientesService.getList();
      setClientesLista((data || []) as ClientePOS[]);
    } catch (err) {
      console.error("Error cargando clientes", err);
    }
  }, [canReadClients]);

  const handleCrearClientePOS = async (
    nuevoClienteData: Omit<ClientePOS, "id">,
  ) => {
    if (!canCreateClients) {
      setError("No tienes permiso para crear clientes desde el POS.");
      return;
    }

    setCargandoCliente(true);
    try {
      type CreateClientePayload = Parameters<typeof clientesService.create>[0];
      const payload: CreateClientePayload = {
        nombres: nuevoClienteData.nombres,
        apellido_paterno: nuevoClienteData.apellido_paterno,
        apellido_materno: nuevoClienteData.apellido_materno ?? undefined,
        telefono: nuevoClienteData.telefono ?? undefined,
        email: nuevoClienteData.email ?? undefined,
      };
      const respuesta = await clientesService.create(payload);
      const nuevoCliente = respuesta || { ...nuevoClienteData, id: Date.now() };
      setClientesLista((prev) => [nuevoCliente as ClientePOS, ...prev]);
      setCliente(nuevoCliente as ClientePOS);
      setModalClienteAbierto(false);
    } catch (error) {
      setError(mensajeDe(error, "No se pudo crear el cliente."));
    } finally {
      setCargandoCliente(false);
    }
  };

  const handlePagarVenta = async (creditoConfig?: CreditCheckoutConfig) => {
    if (!canCreateSales || !canCreatePayments) {
      setError("No tienes permiso para registrar ventas o pagos.");
      return;
    }

    try {
      setProcesandoPago(true);
      setError(null);

      if (!metodoPago) {
        setError("Selecciona un método de pago.");
        return;
      }

      if (!esMetodoCredito && requiereReferencia && !referenciaExterna.trim()) {
        setError("Este método de pago requiere referencia.");
        return;
      }

      if (pagoEfectivoInsuficiente) {
        setError("El monto recibido no puede ser menor al total.");
        return;
      }

      if (esMetodoCredito && !cliente) {
        setError(
          "Para pagar con crédito de tienda debes seleccionar un cliente.",
        );
        return;
      }

      if (esMetodoCredito && !canCreateCredit) {
        setError("No tienes permiso para autorizar créditos.");
        return;
      }

      if (esMetodoCredito && !creditoConfig) {
        setError("Simula y confirma el plan de crédito antes de continuar.");
        return;
      }

      const payload: Parameters<typeof ventasService.crearVentaPOS>[0] = {
        cliente_id: cliente ? cliente.id : null,
        vendedor_id: "1",
        metodo_pago: metodoPago,
        referencia_externa:
          !esMetodoCredito && requiereReferencia
            ? referenciaExterna.trim()
            : null,
        tipo: "PUNTO_VENTA",
        items: carrito.map((item) => {
          const cant = Number(item.cantidad);

          if (!item.id || typeof item.id !== "string") {
            throw new Error(
              `El producto ${item.nombre} no tiene un ID de variante válido.`,
            );
          }

          if (isNaN(cant) || cant <= 0) {
            throw new Error(
              `La cantidad para ${item.nombre} debe ser mayor a 0.`,
            );
          }

          return {
            variante_id: String(item.id),
            cantidad: cant,
            precio_unitario: Number(item.precio),
          };
        }),
        descuento: descuentoManual,
        cupon_codigo: cuponVigente?.codigo ?? null,
        costo_envio: 0,
        credito:
          esMetodoCredito && creditoConfig
            ? {
                enganche: creditoConfig.enganche,
                metodo_enganche: creditoConfig.metodo_enganche,
                referencia_enganche: creditoConfig.referencia_enganche,
                plazo_meses: creditoConfig.plazo_meses,
                frecuencia_pago: creditoConfig.frecuencia_pago,
                fecha_primer_vencimiento:
                  creditoConfig.fecha_primer_vencimiento,
              }
            : undefined,
      };

      const venta = await ventasService.crearVentaPOS(payload, idempotencyKey);

      setCarrito([]);
      setCliente(null);
      setReferenciaExterna("");
      setMontoRecibido(null);
      setDescuentoCapturado(0);
      setCupon(null);
      setIdempotencyKey("");
      setModalCheckoutAbierto(false);

      const folio = venta?.folio ? ` ${venta.folio}` : "";
      setAviso({
        texto: venta?.credito?.id
          ? `Venta a crédito${folio} registrada. Saldo financiado: ${formatMoneda(
              Number(venta.credito.saldo_pendiente || 0),
            )}.`
          : cambio > 0
            ? `Venta${folio} registrada. Cambio: ${formatMoneda(cambio)}.`
            : `Venta${folio} registrada.`,
        ticketId: venta?.id,
      });

      void loadProducts(true);

      if (venta?.id && config?.pos.imprimirTicketAlFinalizar) {
        await handleVerTicket(venta.id);
      }
    } catch (err) {
      console.error("Error al procesar venta:", err);
      setError(mensajeDe(err, "Ocurrió un error al procesar la venta."));
    } finally {
      setProcesandoPago(false);
    }
  };

  const handleCrearApartado = async (apartado: NuevoApartado) => {
    try {
      setProcesandoApartado(true);
      setError(null);

      const creado = await ventasService.crearApartado({
        cliente_id: cliente ? cliente.id : null,
        vendedor_id: 1,
        tipo: "APARTADO",
        ...apartado,
        items: carrito.map((item) => ({
          variante_id: item.id,
          cantidad: item.cantidad,
          precio_unitario: item.precio,
        })),
      });

      setCarrito([]);
      setCliente(null);
      setCupon(null);
      setModalApartadoAbierto(false);
      setAviso({ texto: "Apartado registrado.", ticketId: creado?.id });
      void loadProducts(true);
    } catch (err) {
      setError(mensajeDe(err, "Ocurrió un error al crear el apartado."));
    } finally {
      setProcesandoApartado(false);
    }
  };

  const subtotal = useMemo(
    () => carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0),
    [carrito],
  );

  // Los precios del catálogo ya son precios finales con IVA incluido.
  // Volver a sumar 16% aquí provocaba que el total del frontend no coincidiera
  // con el total transaccional calculado por la API.
  const firmaVenta = `${cliente?.id ?? ""}|${carrito
    .map((item) => `${item.id}:${item.cantidad}`)
    .join(",")}`;
  // Un cupón solo vale para el carrito y el cliente con los que se validó.
  const cuponVigente = cupon?.firma === firmaVenta ? cupon : null;
  const descuentoMaximo = config?.pos.permitirDescuentosManuales
    ? aCentavos((subtotal * config.pos.descuentoManualMaximoPercent) / 100)
    : 0;
  const descuentoManual =
    cuponVigente && !cuponVigente.acumulable
      ? 0
      : Math.min(descuentoCapturado, descuentoMaximo);
  const total = Math.max(
    aCentavos(subtotal - descuentoManual - (cuponVigente?.descuento ?? 0)),
    0,
  );
  const iva = total > 0 ? total - total / 1.16 : 0;

  const cambiarCantidad = useCallback((id: string, delta: number) => {
    setCarrito((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          cantidad: Math.max(1, Math.min(item.stock, item.cantidad + delta)),
        };
      }),
    );
  }, []);

  const eliminarDelCarrito = useCallback((id: string) => {
    setCarrito((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Memoizado para no recrear el array en cada render del POS
  const itemsResumen = useMemo(
    () =>
      carrito.map((item) => ({
        nombre: item.nombre,
        variante: item.variante,
        cantidad: item.cantidad,
        precio: item.precio,
      })),
    [carrito],
  );

  const clienteNombreCheckout = useMemo(
    () =>
      cliente ? `${cliente.nombres} ${cliente.apellido_paterno}` : undefined,
    [cliente],
  );

  const metodoPagoSeleccionado = useMemo(
    () => metodosPagoPOS.find((m) => m.codigo === metodoPago) ?? null,
    [metodosPagoPOS, metodoPago],
  );

  const requiereReferencia = Boolean(
    metodoPagoSeleccionado?.requiere_referencia,
  );

  const permiteCambio = Boolean(
    metodoPagoSeleccionado?.permite_cambio &&
      (config?.pos.permitirCambioEfectivo ?? true),
  );

  const esMetodoCredito = Boolean(metodoPagoSeleccionado?.es_credito);
  const creditoSinCliente = esMetodoCredito && !cliente;

  const cambio = useMemo(() => {
    if (!permiteCambio) return 0;

    return Math.max(aCentavos((montoRecibido ?? total) - total), 0);
  }, [permiteCambio, montoRecibido, total]);

  const pagoEfectivoInsuficiente =
    permiteCambio && montoRecibido !== null && montoRecibido < total;

  const loadMetodosPagoPOS = useCallback(async (preferido: string) => {
    try {
      const metodos = await configuracionService.getMetodosPagoPOS();

      setMetodosPagoPOS(metodos);

      setMetodoPago((prev) => {
        if (prev && metodos.some((m) => m.codigo === prev)) return prev;
        return (
          metodos.find((m) => m.codigo === preferido) ?? metodos[0]
        )?.codigo ?? "";
      });
    } catch (err) {
      console.error("Error cargando métodos de pago POS:", err);
      setMetodosPagoPOS([]);
      setMetodoPago("");
    }
  }, []);

  const handleAbrirCheckout = useCallback(() => {
    if (!canCreateSales || !canCreatePayments) {
      setError("No tienes permiso para procesar pagos.");
      return;
    }

    if (carrito.length === 0) {
      setError("Agrega productos al carrito antes de cobrar.");
      return;
    }

    setReferenciaExterna("");
    setMontoRecibido(null);
    setError(null);
    setAviso(null);
    setIdempotencyKey(
      globalThis.crypto?.randomUUID?.() ??
        `pos-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    );
    setModalCheckoutAbierto(true);
  }, [canCreatePayments, canCreateSales, carrito.length]);

  const handleAplicarCupon = async (codigo: string) => {
    const validado = await ventasService.validarCupon({
      codigo,
      cliente_id: cliente?.id ?? null,
      items: carrito.map((item) => ({
        variante_id: item.id,
        cantidad: item.cantidad,
      })),
    });
    setCupon({ ...validado, firma: firmaVenta });
  };

  const handleVerTicket = async (ticketId: string | number) => {
    try {
      await ventasService.abrirTicketPdf(ticketId, "generacion");
    } catch (err) {
      setError(mensajeDe(err, "No se pudo abrir el ticket."));
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const ajustes = await ventasService.getConfiguracion();
        setConfig(ajustes);
        await loadMetodosPagoPOS(ajustes.pos.metodoPagoDefault);

        if (!canReadCashCut || !ajustes.pos.requerirCorteAbierto) {
          setEstadoCaja(true);
          return;
        }
        setEstadoCaja(Boolean(await ventasService.getCorteActual()));
      } catch (err) {
        // La API vuelve a validar el turno al cobrar.
        setEstadoCaja(true);
        setError(
          mensajeDe(err, "No se pudo consultar la configuración de caja."),
        );
      }
    };
    loadProducts();
    loadClientes();
    init();
  }, [canReadCashCut, loadProducts, loadClientes, loadMetodosPagoPOS]);

  if (!canUsePOS) {
    return (
      <div className={styles.pos}>
        <div className={styles.header}>
          <h1 className={styles.title}>Punto de Venta</h1>
        </div>
        <div className={styles.cajaCerradaState}>
          <div className={styles.cajaCerradaCard}>
            <div className={styles.cajaCerradaIcono}>
              <Package size={36} />
            </div>
            <h2 className={styles.cajaCerradaTitulo}>Acceso restringido</h2>
            <p className={styles.cajaCerradaDesc}>
              No tienes permisos para operar el punto de venta.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.pos}>
      <div className={styles.header}>
        <h1 className={styles.title}>Punto de Venta</h1>
        <div className={styles.headerActions}>
          <span className={styles.date}>
            {new Date().toLocaleDateString("es-MX", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </span>
        </div>
      </div>

      {error ? (
        <div className={styles.errorMessage} role="alert">
          {error}
        </div>
      ) : null}

      {aviso ? (
        <div className={styles.aviso} role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{aviso.texto}</span>
          {aviso.ticketId ? (
            <button
              type="button"
              onClick={() => void handleVerTicket(aviso.ticketId!)}
            >
              Ver ticket
            </button>
          ) : null}
          <button
            type="button"
            aria-label="Cerrar aviso"
            onClick={() => setAviso(null)}
          >
            <X size={16} />
          </button>
        </div>
      ) : null}

      {estadoCaja === null ? (
        <div className={styles.emptyState}>
          <p className={styles.emptyTitle}>Consultando la caja...</p>
        </div>
      ) : estadoCaja ? (
        <div className={styles.mainGrid}>
          <div className={styles.productosPanel}>
            <div className={styles.searchBox}>
              <Search size={20} />
              <input
                type="text"
                aria-label="Buscar producto o escanear código"
                placeholder="Busca por nombre o escanea el código de barras"
                autoFocus
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void handleBuscarCodigo();
                }}
                className={styles.searchInput}
              />
            </div>

            <div className={styles.productosGrid}>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className={styles.productSkeleton}>
                    <div className={styles.skeletonImage}></div>
                    <div className={styles.skeletonText}></div>
                    <div className={styles.skeletonPrice}></div>
                  </div>
                ))
              ) : productosOrdenados.length > 0 ? (
                productosOrdenados.map((producto) => {
                  const sinStock = Number(producto.stock_total || 0) <= 0;

                  const abrirVariantes = () => {
                    if (sinStock) return;
                    handleOpenVariantes(producto);
                  };

                  return (
                    <div
                      key={producto.id}
                      className={`${styles.productoCard} ${
                        sinStock ? styles.productoCardSinStock : ""
                      }`}
                      onClick={abrirVariantes}
                      role="button"
                      tabIndex={sinStock ? -1 : 0}
                      aria-disabled={sinStock}
                      title={
                        sinStock
                          ? "Producto sin stock disponible"
                          : producto.nombre
                      }
                      onKeyDown={(e) => {
                        if (sinStock) return;

                        if (e.key === "Enter" || e.key === " ") {
                          handleOpenVariantes(producto);
                        }
                      }}
                    >
                      <div className={styles.productoIcono}>
                        <Package size={32} />
                      </div>

                      <div className={styles.productoInfo}>
                        <h3 className={styles.productoNombre}>
                          {producto.nombre}
                        </h3>

                        <p className={styles.productoSku}>
                          SKU: {producto.sku ?? "N/A"}
                        </p>

                        <div className={styles.productoFooter}>
                          <span className={styles.productoPrecio}>
                            {formatMoneda(producto.precio_venta)}
                          </span>

                          <span
                            className={`${styles.stockBadge} ${
                              sinStock
                                ? styles.stockSinStock
                                : producto.stock_total < 10
                                  ? styles.stockBajo
                                  : ""
                            }`}
                          >
                            {sinStock
                              ? "Sin stock"
                              : `Stock: ${producto.stock_total}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className={styles.emptyState}>
                  <AlertCircle size={48} />
                  <p className={styles.emptyTitle}>No existen productos</p>
                  <p className={styles.emptySubtitle}>
                    Intente con otro término de búsqueda.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className={styles.carritoPanel}>
            <div className={styles.clienteCard}>
              <div className={styles.clienteHeader}>
                <User size={20} aria-hidden="true" />
                <span className={styles.clienteLabel}>Cliente</span>
                {cliente ? (
                  <button
                    type="button"
                    className={styles.clienteQuitar}
                    onClick={() => setCliente(null)}
                  >
                    Quitar
                  </button>
                ) : null}
              </div>

              <button
                className={styles.clienteBtn}
                type="button"
                title={cliente ? "Cambiar cliente" : undefined}
                onClick={() => setModalClienteAbierto(true)}
              >
                {cliente ? (
                  <span className={styles.clienteInfo}>
                    <span className={styles.clienteNombre}>
                      {`${cliente.nombres} ${cliente.apellido_paterno} ${cliente.apellido_materno || ""}`.trim()}
                    </span>
                    {cliente.telefono ? (
                      <span className={styles.clienteTel}>
                        Tel: {cliente.telefono}
                      </span>
                    ) : null}
                    {cliente.tiene_credito ? (
                      <span className={styles.clienteCredito}>
                        <span>
                          Límite: {formatMoneda(cliente.limite_credito || 0)}
                        </span>
                        <span>
                          Deuda: {formatMoneda(cliente.saldo_deudor || 0)}
                        </span>
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className={styles.clientePlaceholder}>
                    Seleccionar o crear cliente
                  </span>
                )}
              </button>
            </div>

            <div className={styles.carritoCard}>
              <div className={styles.carritoHeader}>
                <h2 className={styles.carritoTitle}>
                  <ShoppingCart size={20} />
                  Carrito de Compra
                </h2>
                {carrito.length > 0 && (
                  <span className={styles.carritoBadge}>{carrito.length}</span>
                )}
              </div>

              {carrito.length === 0 ? (
                <div className={styles.carritoVacio}>
                  {loading ? (
                    <RefreshCw size={48} className={styles.spinning} />
                  ) : (
                    <ShoppingCart size={48} />
                  )}
                  <p className={styles.vacioTitle}>
                    {loading ? "Cargando..." : "Carrito vacío"}
                  </p>
                  <p className={styles.vacioSubtitle}>
                    {loading
                      ? "Consultando productos..."
                      : "Agrega productos desde el panel izquierdo"}
                  </p>
                </div>
              ) : (
                <>
                  <div className={styles.carritoItems}>
                    {carrito.map((item) => (
                      <div key={item.id} className={styles.carritoItem}>
                        <div className={styles.itemInfo}>
                          <h4 className={styles.itemNombre}>{item.nombre}</h4>
                          <div className={styles.itemPrecioWrap}>
                            <p className={styles.itemPrecioUnit}>
                              {formatMoneda(item.precio)} c/u
                            </p>
                            <p className={styles.itemSubtotal}>
                              {formatMoneda(item.precio * item.cantidad)}
                            </p>
                          </div>
                          {item.variante && (
                            <span className={styles.itemVariante}>
                              {item.variante}
                            </span>
                          )}
                        </div>

                        <div className={styles.itemControls}>
                          <div className={styles.cantidadControl}>
                            <button
                              className={styles.cantidadBtn}
                              onClick={() => cambiarCantidad(item.id, -1)}
                              type="button"
                            >
                              <Minus size={16} />
                            </button>
                            <span className={styles.cantidadText}>
                              {item.cantidad}
                            </span>
                            <button
                              className={styles.cantidadBtn}
                              onClick={() => cambiarCantidad(item.id, 1)}
                              type="button"
                            >
                              <Plus size={16} />
                            </button>
                          </div>
                          <button
                            className={styles.eliminarBtn}
                            onClick={() => eliminarDelCarrito(item.id)}
                            type="button"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className={styles.resumen}>
                    <div className={styles.resumenRow}>
                      <span>Subtotal:</span>
                      <span>{formatMoneda(subtotal)}</span>
                    </div>
                    {total < subtotal ? (
                      <div className={styles.resumenRow}>
                        <span>Descuento:</span>
                        <span>{formatMoneda(total - subtotal)}</span>
                      </div>
                    ) : null}
                    <div className={styles.resumenRow}>
                      <span>IVA incluido (16%):</span>
                      <span>{formatMoneda(iva)}</span>
                    </div>
                    <div className={styles.resumenTotal}>
                      <span>Total:</span>
                      <span>{formatMoneda(total)}</span>
                    </div>
                  </div>
                </>
              )}

              <div className={styles.acciones}>
                <button
                  className={styles.procesarBtn}
                  disabled={
                    carrito.length === 0 ||
                    procesandoPago ||
                    !canCreateSales ||
                    !canCreatePayments
                  }
                  type="button"
                  onClick={handleAbrirCheckout}
                >
                  <CreditCard size={20} />
                  {procesandoPago ? "Procesando..." : "Procesar Pago"}
                </button>

                <button
                  className={styles.apartarBtn}
                  disabled={
                    carrito.length === 0 ||
                    procesandoApartado ||
                    !canCreateSales
                  }
                  type="button"
                  onClick={() => {
                    if (!cliente) {
                      setError("Selecciona un cliente para crear el apartado.");
                      return;
                    }
                    if (!canCreateSales) {
                      setError("No tienes permiso para crear apartados.");
                      return;
                    }
                    setError(null);
                    setAviso(null);
                    setModalApartadoAbierto(true);
                  }}
                >
                  <Receipt size={20} />
                  {procesandoApartado ? "Apartando..." : "Apartar"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className={styles.cajaCerradaState}>
          <div className={styles.cajaCerradaCard}>
            <div className={styles.cajaCerradaIcono}>
              <Package size={36} />
            </div>
            <h2 className={styles.cajaCerradaTitulo}>Caja cerrada</h2>
            <p className={styles.cajaCerradaDesc}>
              Para operar el punto de venta es necesario realizar la{" "}
              <strong>apertura de caja</strong> (corte de caja). Sin esto no se
              pueden registrar ventas ni apartados.
            </p>
            <p className={styles.cajaCerradaHint}>
              <Link to="/corte">Ir a corte de caja</Link>
            </p>
          </div>
        </div>
      )}

      {modalVariantesAbierto && productoModal && (
        <ModalVariantes
          producto={productoModal}
          variantesRaw={variantesActuales}
          onCerrar={() => {
            setModalVariantesAbierto(false);
            setProductoModal(null);
            setVariantesActuales([]);
          }}
          onAgregar={handleAgregarVariante}
        />
      )}

      <ModalCliente
        isOpen={modalClienteAbierto}
        clientes={clientesLista}
        clienteActual={cliente}
        onSeleccionar={(c) => {
          setCliente(c);
          setModalClienteAbierto(false);
        }}
        onCrearCliente={handleCrearClientePOS}
        onCerrar={() => setModalClienteAbierto(false)}
        cargando={cargandoCliente}
      />

      <ModalCheckout
        isOpen={modalCheckoutAbierto}
        items={itemsResumen}
        subtotal={subtotal}
        iva={iva}
        error={error}
        descuentos={{
          manual: descuentoManual,
          maximo: descuentoMaximo,
          maximoPercent: config?.pos.descuentoManualMaximoPercent ?? 0,
          onManualChange: setDescuentoCapturado,
          cupon: cuponVigente,
          onAplicarCupon: handleAplicarCupon,
          onQuitarCupon: () => setCupon(null),
        }}
        total={total}
        cliente={cliente}
        procesando={procesandoPago}
        onPagar={handlePagarVenta}
        onCerrar={() => setModalCheckoutAbierto(false)}
        metodosPago={metodosPagoPOS}
        metodoPago={metodoPago}
        onMetodoPagoChange={(codigo) => {
          setMetodoPago(codigo);
          setReferenciaExterna("");
          setMontoRecibido(null);
        }}
        referenciaExterna={referenciaExterna}
        onReferenciaExternaChange={setReferenciaExterna}
        montoRecibido={montoRecibido}
        onMontoRecibidoChange={setMontoRecibido}
        cambio={cambio}
        requiereReferencia={requiereReferencia}
        permiteCambio={permiteCambio}
        pagoEfectivoInsuficiente={pagoEfectivoInsuficiente}
        esMetodoCredito={esMetodoCredito}
        creditoSinCliente={creditoSinCliente}
        canAuthorizeCredit={canCreateCredit}
      />

      {modalApartadoAbierto && config ? (
        <ModalApartado
          articulos={carrito.length}
          total={subtotal}
          sinDescuentos={total < subtotal}
          clienteNombre={clienteNombreCheckout}
          config={config.apartados}
          metodosPago={metodosPagoPOS.filter((m) => !m.es_credito)}
          procesando={procesandoApartado}
          error={error}
          onApartar={(apartado) => void handleCrearApartado(apartado)}
          onCerrar={() => setModalApartadoAbierto(false)}
        />
      ) : null}
    </div>
  );
};

export default POS;
