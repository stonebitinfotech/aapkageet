import { useState } from 'react';
import { siteData } from '../../lib/siteData';
import { addItem } from '../../storefront/cart';

const money = (paise) => `₹${(paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/* Product page for products added in the admin panel (the original products keep their designed pages). */
export default function ProductView() {
  const product = siteData?.product;
  const [image, setImage] = useState(0);
  const [qty, setQty] = useState(1);
  if (!product) return <div className="st-wrap st-empty"><h1>Product not found</h1><a className="st-btn" href="/collections/all">See all products</a></div>;

  const images = product.images?.length ? product.images : [];
  const available = product.available && (product.stock == null || product.stock > 0);
  const off = product.compareAtPrice > product.price ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0;
  const variant = product.variantId || product._id;

  const addToCart = () => { addItem(variant, qty); window.location.href = '/cart'; };
  const buyNow = () => { window.location.href = `/checkout?items=${variant}:${qty}`; };

  return (
    <>
      <div className="st-wrap st-product">
        <div>
          <div className="st-gallery-main">{images[image] ? <img src={images[image].url} alt={images[image].alt || product.title} /> : null}</div>
          {images.length > 1 && (
            <div className="st-thumbs">
              {images.map((img, i) => <button key={img.url} type="button" className={i === image ? 'on' : ''} onClick={() => setImage(i)} aria-label={`Image ${i + 1}`}><img src={img.url} alt="" /></button>)}
            </div>
          )}
        </div>
        <div>
          {product.type && <div className="st-eyebrow">{product.type}</div>}
          <h1 className="st-title">{product.title}</h1>
          <div className="st-price">
            <b>{money(product.price)}</b>
            {off > 0 && <><s>{money(product.compareAtPrice)}</s><em>SAVE {off}%</em></>}
          </div>
          {product.shortDescription && <p className="st-short">{product.shortDescription}</p>}
          {available ? (
            <>
              <div className="st-qty">
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
                <input type="number" min="1" value={qty} onChange={(e) => setQty(Math.max(1, parseInt(e.target.value, 10) || 1))} aria-label="Quantity" />
                <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity">+</button>
              </div>
              <div className="st-actions">
                <button type="button" className="st-btn alt" onClick={addToCart}>Add to cart</button>
                <button type="button" className="st-btn" onClick={buyNow}>Buy it now</button>
              </div>
            </>
          ) : <div className="st-sold">Sold out</div>}
          <div className="st-trust"><span>🔒 Secure payment</span><span>⚡ Instant delivery</span><span>🧾 GST inclusive</span></div>
        </div>
      </div>
      {product.description && (
        <div className="st-wrap st-desc">
          <h2 className="st-h">Description</h2>
          <div className="st-prose" dangerouslySetInnerHTML={{ __html: product.description }} />
        </div>
      )}
    </>
  );
}
