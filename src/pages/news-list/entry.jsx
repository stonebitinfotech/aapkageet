import { createRoot } from 'react-dom/client';
import SiteChrome from '../../components/site/SiteChrome';
import { siteData } from '../../lib/siteData';

const date = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

function NewsList() {
  const news = siteData?.newsPage || { items: [], page: 1, pages: 1 };
  return (
    <div className="st-wrap">
      <div className="st-hero">
        <div className="st-eyebrow">Stories & ideas</div>
        <h1>News</h1>
        <p>Gift ideas, real stories and everything about personalised songs.</p>
      </div>
      {news.items.length ? (
        <div className="st-cards">
          {news.items.map((n) => (
            <a key={n.slug} className="st-card" href={`/blogs/news/${n.slug}`}>
              <div className="st-card-img">{n.coverImage && <img src={n.coverImage} alt="" loading="lazy" />}</div>
              <div className="st-card-body">
                <time dateTime={n.publishedAt}>{date(n.publishedAt)}</time>
                <h2>{n.title}</h2>
                {n.excerpt && <p>{n.excerpt}</p>}
              </div>
            </a>
          ))}
        </div>
      ) : <p className="st-empty">No articles yet — check back soon.</p>}
      {news.pages > 1 && (
        <nav className="st-pager" aria-label="Pages">
          {news.page > 1 && <a className="st-btn alt" href={`/blogs/news?page=${news.page - 1}`}>← Newer</a>}
          {news.page < news.pages && <a className="st-btn alt" href={`/blogs/news?page=${news.page + 1}`}>Older →</a>}
        </nav>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<SiteChrome><NewsList /></SiteChrome>);
