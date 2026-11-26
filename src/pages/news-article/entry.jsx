import { createRoot } from 'react-dom/client';
import SiteChrome from '../../components/site/SiteChrome';
import { siteData } from '../../lib/siteData';

function Article() {
  const a = siteData?.article;
  if (!a) return <div className="st-wrap st-empty"><h1>Article not found</h1><a className="st-btn" href="/blogs/news">All news</a></div>;
  return (
    <article className="st-wrap st-article">
      <a className="st-back" href="/blogs/news">← All news</a>
      <h1 className="st-title">{a.title}</h1>
      <div className="st-meta">
        <time dateTime={a.publishedAt}>{new Date(a.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</time>
        {a.author && <> · {a.author}</>}
      </div>
      {a.coverImage && <img className="st-cover" src={a.coverImage} alt="" />}
      <div className="st-prose" dangerouslySetInnerHTML={{ __html: a.content || '' }} />
    </article>
  );
}

createRoot(document.getElementById('root')).render(<SiteChrome><Article /></SiteChrome>);
