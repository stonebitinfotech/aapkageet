import { Link, useParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import Icon from '../components/Icon';
import RichText from '../components/RichText';
import { ImageField } from '../components/Media';
import { SeoFields, SlugField } from '../components/SeoFields';
import { Badge, Card, Field, Input, PageHeader, Select, Toggle } from '../components/ui';
import { useResource } from '../lib/useResource';
import { rupees, toPaise, toRupeeInput, date, slugify } from '../lib/format';

export function ProductsList() {
  return (
    <>
      <PageHeader title="Products" description="Everything you sell on the site.">
        <Link className="btn btn-primary" to="/admin/products/new"><Icon name="plus" /> Add product</Link>
      </PageHeader>
      <DataTable
        endpoint="/products"
        itemName="product"
        searchPlaceholder="Title, slug, SKU, tag…"
        filters={[{ key: 'status', label: 'Status', options: [['active', 'Active'], ['draft', 'Draft'], ['archived', 'Archived']] }]}
        rowHref={(p) => `/admin/products/${p._id}`}
        columns={[
          { key: 'title', label: 'Product', sortable: true, render: (p) => (
            <div className="title-cell">
              {p.images?.[0]?.url ? <img className="thumb" src={p.images[0].url} alt="" /> : <span className="thumb" />}
              <span><Link className="main-link" to={`/admin/products/${p._id}`}>{p.title}</Link><div className="faint">/products/{p.slug}</div></span>
            </div>
          ) },
          { key: 'price', label: 'Price', sortable: true, className: 'num', render: (p) => <>{rupees(p.price)}{p.compareAtPrice ? <div className="faint"><s>{rupees(p.compareAtPrice)}</s></div> : null}</> },
          { key: 'available', label: 'Stock', render: (p) => (p.available ? (p.stock == null ? 'Unlimited' : `${p.stock} left`) : <Badge status="false">Sold out</Badge>) },
          { key: 'status', label: 'Status', sortable: true, render: (p) => <Badge status={p.status} /> },
          { key: 'updatedAt', label: 'Updated', sortable: true, render: (p) => date(p.updatedAt) },
        ]}
      />
    </>
  );
}

const EMPTY = { title: '', slug: '', shortDescription: '', description: '', price: '', compareAtPrice: '', sku: '', available: true, stock: '', images: [], tags: [], type: '', vendor: '', status: 'draft', metaTitle: '', metaDescription: '' };
const toForm = (p) => ({ ...EMPTY, ...p, price: toRupeeInput(p.price), compareAtPrice: toRupeeInput(p.compareAtPrice), stock: p.stock ?? '' });
const toApi = (f) => ({ ...f, price: toPaise(f.price), compareAtPrice: toPaise(f.compareAtPrice), stock: f.stock === '' ? null : Number(f.stock), tags: typeof f.tags === 'string' ? f.tags.split(',').map((t) => t.trim()).filter(Boolean) : f.tags });

export function ProductForm() {
  const { id } = useParams();
  const { data: f, set, save, saving, errors, isNew } = useResource('/products', id, EMPTY, { listPath: '/admin/products', name: 'Product', toForm, toApi });
  if (!f) return <div className="ad-skel" style={{ height: 400 }} />;
  const images = f.images || [];
  const setImage = (i, url) => set({ images: url ? Object.assign([...images], { [i]: { url, alt: images[i]?.alt || f.title } }) : images.filter((_, n) => n !== i) });

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <PageHeader title={isNew ? 'Add product' : f.title || 'Product'} description={isNew ? 'Fill in the details and save.' : `Last updated ${date(f.updatedAt)}`}>
        <Link className="btn btn-ghost" to="/admin/products">Back</Link>
        {!isNew && f.status === 'active' && <a className="btn btn-ghost" href={`/products/${f.slug}`} target="_blank" rel="noreferrer"><Icon name="external" /> View</a>}
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save product'}</button>
      </PageHeader>
      <div className="ad-grid ad-grid-2">
        <div className="ad-stack">
          <Card title="Details">
            <div className="ad-form">
              <Input label="Title" value={f.title} error={errors.title} required
                onChange={(title) => set({ title, ...(isNew && (!f.slug || f.slug === slugify(f.title)) ? { slug: slugify(title) } : {}) })} />
              <Input label="Short description" value={f.shortDescription} onChange={(shortDescription) => set({ shortDescription })} hint="One line for cards and listings." />
              <Field label="Description">{() => <RichText value={f.description} onChange={(description) => set({ description })} />}</Field>
            </div>
          </Card>
          <Card title="Images">
            <div className="ad-form">
              {images.map((img, i) => <ImageField key={i} label={i === 0 ? 'Main image' : `Image ${i + 1}`} value={img.url} onChange={(url) => setImage(i, url)} />)}
              <ImageField label={images.length ? 'Add another image' : 'Main image'} value="" onChange={(url) => url && setImage(images.length, url)} />
            </div>
          </Card>
          <Card title="Search engine listing (SEO)">
            <div className="ad-form">
              <SlugField value={f.slug} onChange={(slug) => set({ slug })} prefix="/products/" error={errors.slug} />
              <SeoFields title={f.metaTitle} description={f.metaDescription} onChange={set} fallbackTitle={f.title} fallbackDescription={f.shortDescription} url={`/products/${f.slug}`} />
            </div>
          </Card>
        </div>
        <div className="ad-stack">
          <Card title="Status">
            <div className="ad-form">
              <Select label="Visibility" value={f.status} onChange={(status) => set({ status })} options={[['active', 'Active — on the site'], ['draft', 'Draft — hidden'], ['archived', 'Archived']]} />
              <Toggle label="Available to buy" checked={f.available} onChange={(available) => set({ available })} />
            </div>
          </Card>
          <Card title="Pricing">
            <div className="ad-form">
              <Input label="Price (₹)" type="number" min="0" step="0.01" value={f.price} onChange={(price) => set({ price })} error={errors.price} required />
              <Input label="Compare-at price (₹)" type="number" min="0" step="0.01" value={f.compareAtPrice} onChange={(compareAtPrice) => set({ compareAtPrice })} hint="Shown crossed out, e.g. ₹1,499." />
            </div>
          </Card>
          <Card title="Inventory & organisation">
            <div className="ad-form">
              <Input label="SKU" value={f.sku} onChange={(sku) => set({ sku })} />
              <Input label="Stock" type="number" min="0" value={f.stock} onChange={(stock) => set({ stock })} hint="Leave empty for unlimited (digital products)." />
              <Input label="Type" value={f.type} onChange={(type) => set({ type })} placeholder="e.g. Personalised Song" />
              <Input label="Tags" value={Array.isArray(f.tags) ? f.tags.join(', ') : f.tags} onChange={(tags) => set({ tags })} hint="Comma separated. Used by search." />
            </div>
          </Card>
        </div>
      </div>
    </form>
  );
}
