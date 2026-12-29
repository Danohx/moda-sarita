import {
  categoriasApi,
  type Categoria,
} from "@shared/api/categorias.api";
import { coloresApi, type Color } from "@shared/api/colores.api";
import { productosApi, type Producto } from "@shared/api/productos.api";
import { tallasApi, type Talla } from "@shared/api/tallas.api";

export type CatalogOptions = {
  categories: Categoria[];
  sizes: Talla[];
  colors: Color[];
};

export async function getCatalogOptions(): Promise<CatalogOptions> {
  const [categoriesResult, sizesResult, colorsResult] = await Promise.allSettled([
    categoriasApi.getAllPublic(),
    tallasApi.getAllPublic(),
    coloresApi.getAllPublic(),
  ]);

  return {
    categories:
      categoriesResult.status === "fulfilled"
        ? categoriesResult.value.data.filter((item) => item.activo !== false)
        : [],
    sizes:
      sizesResult.status === "fulfilled"
        ? sizesResult.value.data.filter((item) => item.activo !== false)
        : [],
    colors:
      colorsResult.status === "fulfilled"
        ? colorsResult.value.data.filter((item) => item.activo !== false)
        : [],
  };
}

export async function getCatalogProducts(filters: {
  q?: string;
  categoryId?: string;
  sizeId?: string;
  colorId?: string;
}): Promise<Producto[]> {
  const response = await productosApi.getAllPublic({
    q: filters.q || undefined,
    categoriaId: filters.categoryId || undefined,
    tallaId: filters.sizeId || undefined,
    colorId: filters.colorId || undefined,
  });

  return response.data.filter((product) => product.activo !== false);
}
