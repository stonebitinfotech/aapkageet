import catalog from './data/catalog.json';
import { siteData } from '../lib/siteData';

/*
 * Product catalogue for the cart, search and checkout.
 * With the backend, prices/titles/availability come from the database (Admin → Products);
 * the saved catalogue keeps the image sizes of the original products.
 */
const saved = new Map(catalog.products.map((p) => [String(p.id), p]));

export const products = siteData?.catalog
  ? siteData.catalog.map((p) => {
      const original = saved.get(String(p.id));
      const sameImage = original?.image && (!p.image || p.image.src === original.image.w300 || p.image.src === original.image.src);
      return { ...p, image: sameImage ? original.image : p.image, createdAt: p.createdAt || original?.createdAt };
    })
  : catalog.products;

const byId = new Map(products.map((p) => [String(p.id), p]));
const byVariant = new Map(products.map((p) => [String(p.variant.id), p]));

export const productById = (id) => byId.get(String(id));
export const productByVariant = (variantId) => byVariant.get(String(variantId));
