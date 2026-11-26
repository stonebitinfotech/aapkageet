import { Link, useParams } from 'react-router-dom';
import DataTable from '../components/DataTable';
import Icon from '../components/Icon';
import RichText from '../components/RichText';
import { ImageField } from '../components/Media';
import { SeoFields, SlugField } from '../components/SeoFields';
import { Badge, Card, Field, Input, PageHeader, Select } from '../components/ui';
import { useResource } from '../lib/useResource';
import { date, slugify } from '../lib/format';

export function NewsList() {
  return (
    <>
      <PageHeader title="News" description="Articles and stories for the blog.">
        <Link className="btn btn-primary" to="/admin/news/new"><Icon name="plus" /> Write article</Link>
      </PageHeader>
      <DataTable
        endpoint="/news"
        itemName="article"
        searchPlaceholder="Title, slug, tag…"
        filters={[{ key: 'status', label: 'Status', options: [['published', 'Published'], ['draft', 'Draft']] }]}
        rowHref={(n) => `/admin/news/${n._id}`}
        columns={[
          { key: 'title', label: 'Article', sortable: true, render: (n) => (
            <div className="title-cell">
              {n.coverImage ? <img className="thumb" src={n.coverImage} alt="" /> : <span className="thumb" />}
              <span><Link className="main-link" to={`/admin/news/${n._id}`}>{n.title}</Link><div className="faint">/blogs/news/{n.slug}</div></span>
            </div>
          ) },
          { key: 'status', label: 'Status', sortable: true, render: (n) => <Badge status={n.status} /> },
          { key: 'publishedAt', label: 'Published', sortable: true, render: (n) => date(n.publishedAt) },
          { key: 'updatedAt', label: 'Updated', sortable: true, render: (n) => date(n.updatedAt) },
        ]}
      />
    </>
  );
}

const EMPTY = { title: '', slug: '', excerpt: '', content: '', coverImage: '', author: '', tags: [], status: 'draft', publishedAt: '', metaTitle: '', metaDescription: '' };
const toForm = (n) => ({ ...EMPTY, ...n, publishedAt: n.publishedAt ? n.publishedAt.slice(0, 16) : '' });
const toApi = (f) => ({ ...f, publishedAt: f.publishedAt || null, tags: typeof f.tags === 'string' ? f.tags.split(',').map((t) => t.trim()).filter(Boolean) : f.tags });

export function NewsForm() {
  const { id } = useParams();
  const { data: f, set, save, saving, errors, isNew } = useResource('/news', id, EMPTY, { listPath: '/admin/news', name: 'Article', toForm, toApi });
  if (!f) return <div className="ad-skel" style={{ height: 400 }} />;
  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }}>
      <PageHeader title={isNew ? 'Write article' : f.title || 'Article'}>
        <Link className="btn btn-ghost" to="/admin/news">Back</Link>
        {!isNew && f.status === 'published' && <a className="btn btn-ghost" href={`/blogs/news/${f.slug}`} target="_blank" rel="noreferrer"><Icon name="external" /> View</a>}
        <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : f.status === 'published' ? 'Save & publish' : 'Save draft'}</button>
      </PageHeader>
      <div className="ad-grid ad-grid-2">
        <div className="ad-stack">
          <Card>
            <div className="ad-form">
              <Input label="Title" value={f.title} error={errors.title} required
                onChange={(title) => set({ title, ...(isNew && (!f.slug || f.slug === slugify(f.title)) ? { slug: slugify(title) } : {}) })} />
              <Input label="Excerpt" multiline rows={2} value={f.excerpt} onChange={(excerpt) => set({ excerpt })} hint="Short summary shown in the news list." />
              <Field label="Content">{() => <RichText value={f.content} onChange={(content) => set({ content })} />}</Field>
            </div>
          </Card>
          <Card title="Search engine listing (SEO)">
            <div className="ad-form">
              <SlugField value={f.slug} onChange={(slug) => set({ slug })} prefix="/blogs/news/" error={errors.slug} />
              <SeoFields title={f.metaTitle} description={f.metaDescription} onChange={set} fallbackTitle={f.title} fallbackDescription={f.excerpt} url={`/blogs/news/${f.slug}`} />
            </div>
          </Card>
        </div>
        <div className="ad-stack">
          <Card title="Publishing">
            <div className="ad-form">
              <Select label="Status" value={f.status} onChange={(status) => set({ status })} options={[['draft', 'Draft — hidden'], ['published', 'Published']]} />
              <Input label="Publish date" type="datetime-local" value={f.publishedAt} onChange={(publishedAt) => set({ publishedAt })} hint="Empty = now when published. A future date schedules it." />
              <Input label="Author" value={f.author} onChange={(author) => set({ author })} />
              <Input label="Tags" value={Array.isArray(f.tags) ? f.tags.join(', ') : f.tags} onChange={(tags) => set({ tags })} hint="Comma separated." />
            </div>
          </Card>
          <Card title="Cover image"><ImageField value={f.coverImage} onChange={(coverImage) => set({ coverImage })} /></Card>
        </div>
      </div>
    </form>
  );
}
