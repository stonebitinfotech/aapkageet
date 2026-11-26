import { cartLines } from '../../storefront/cart';
import { productByVariant } from '../../storefront/catalog';

/*
 * Items being bought:
 *   /checkout                       → everything in the cart
 *   /checkout?items=VARIANT:QTY,…   → "Buy it now" (only that product, cart untouched)
 */
export function readCheckoutItems(search = window.location.search) {
  const param = new URLSearchParams(search).get('items');
  const lines = param
    ? param.split(',').map((part) => {
        const [variantId, quantity] = part.split(':');
        return { variantId, quantity: Math.max(1, parseInt(quantity, 10) || 1) };
      })
    : cartLines().map(({ variantId, quantity }) => ({ variantId, quantity }));

  return lines
    .map(({ variantId, quantity }) => {
      const product = productByVariant(variantId);
      if (!product) return null;
      return {
        variantId: String(product.variant.id),
        productId: String(product.id),
        title: product.title,
        image: product.image?.w300 || null,
        quantity,
        price: product.variant.price,
        linePrice: product.variant.price * quantity,
      };
    })
    .filter(Boolean);
}
