import "server-only";

import { and, asc, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { products, productMedia, productVariants } from "@/lib/db/schema";
import { imageUrl } from "@/helpers/storage/s3";
import { productsData, type ProductItem } from "@/data/products";

const published = inArray(products.status, ["active", "out_of_stock"]);
const productRelations = {
  category: true as const,
  productCategories: { with: { category: true as const } },
  variants: { orderBy: [asc(productVariants.name)] },
  media: { orderBy: [asc(productMedia.position), asc(productMedia.id)] },
};

type ProductRecord = NonNullable<Awaited<ReturnType<typeof readProduct>>>;

function readProduct(slug: string) {
  return db.query.products.findFirst({
    where: and(published, eq(products.slug, slug)),
    with: productRelations,
  });
}

async function toProduct(row: ProductRecord): Promise<ProductItem> {
  const media = await Promise.all(row.media.map(async image => ({ ...image, url: await imageUrl(image.key) })));
  const mainImages = media.filter(image => !image.variantId).map(image => image.url);
  const images = mainImages.length ? mainImages : media.map(image => image.url);
  const attachedCategories = row.productCategories.map(link => link.category);
  const primaryCategory = attachedCategories.find(category => category.id === row.categoryId) ?? row.category;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    price: Number(row.price),
    category: primaryCategory?.name ?? "",
    categorySlug: primaryCategory?.slug,
    categories: attachedCategories,
    description: row.description ?? "",
    shortDescription: row.shortDescription ?? "",
    metaTitle: row.metaTitle ?? undefined,
    metaDescription: row.metaDescription ?? undefined,
    createdAt: row.createdAt.toISOString(),
    inStock: row.status === "active" && (!row.variants.length || row.variants.some(variant => variant.stock === null || variant.stock > 0)),
    images: images.length ? images : ["/product-placeholder.svg"],
    variants: row.variants.map(variant => ({
      id: variant.id,
      name: variant.name,
      price: Number(variant.price),
      stock: variant.stock,
      images: media.filter(image => image.variantId === variant.id).map(image => image.url),
    })),
  };
}

export async function getCatalogProduct(identifier: string) {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  const row = await db.query.products.findFirst({
    where: and(published, or(eq(products.slug, identifier), sql`lower(${products.name}) = ${identifier.toLowerCase()}`)),
    with: productRelations,
  });
  return row ? toProduct(row) : null;
}

export async function getShopProducts() {
  "use cache";
  cacheTag("products");
  cacheLife("hours");

  const rows = await db.query.products.findMany({
    where: published,
    with: productRelations,
    orderBy: [desc(products.createdAt), asc(products.id)],
  });
  return Promise.all(rows.map(toProduct));
}

export async function getStoreProduct(slug: string) {
  "use cache";
  cacheTag("products", `product-${slug}`);
  cacheLife("hours");

  try {
    const row = await readProduct(slug);
    if (row) return await toProduct(row);
  } catch {}
  return productsData.find(
    (p) =>
      p.slug.toLowerCase() === slug.toLowerCase() ||
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === slug.toLowerCase()
  );
}

async function getCachedRelatedStoreProducts(productId: string, productSlug: string) {
  "use cache";
  cacheTag("products", `product-${productSlug}`);
  cacheLife("hours");

  try {
    const rows = await db.query.products.findMany({
      where: and(published, ne(products.id, productId)),
      with: productRelations,
      orderBy: [
        sql`case when exists (select 1 from product_categories related_category where related_category.product_id = ${products.id} and related_category.category_id in (select category_id from product_categories current_category where current_category.product_id = ${productId})) then 0 else 1 end`,
        desc(products.createdAt), asc(products.id),
      ],
      limit: 4,
    });
    if (rows && rows.length > 0) return Promise.all(rows.map(toProduct));
  } catch {}
  return productsData.filter((p) => p.slug !== productSlug).slice(0, 4);
}

export async function getRelatedStoreProducts(product: ProductItem) {
  return getCachedRelatedStoreProducts(product.id, product.slug);
}
