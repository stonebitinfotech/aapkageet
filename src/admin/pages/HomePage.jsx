import { useEffect, useState } from 'react';
import { Empty } from '../components/ui';
import { api } from '../lib/api';
import { PageEditor } from './Pages';

/* Clear names for the home page's sections (the song page), in the order they appear on the site. */
const NAMES = {
  'main/00-shell-top': 'Page start (hidden helper link)',
  'main/01-hero': 'Top banner — headline, name box, phone video, reviews',
  'main/02-hero-enhancements': 'Top banner extras — name preview, voice choice, order pop-ups',
  'main/03-product-form': 'Hidden shop buttons (Add to cart / Buy it now)',
  'main/04-offer-panel': 'Offer box — countdown, sample tiles, sticky buy bar',
  'main/05-order-form-styling': 'Old order form (EasySell) styling — not used any more',
  'main/06-song-player': 'Song player — real sample songs',
  'main/07-occasions': 'Occasions — a card for every occasion',
  'main/08-deliveries': 'Real deliveries — WhatsApp screenshots',
  'main/09-marquee-top': 'Scrolling text strip (top)',
  'main/10-how-it-works': 'How it works — 3 steps',
  'main/11-reactions': 'Reactions — customer reaction videos',
  'main/12-marquee-bottom': 'Scrolling text strip (bottom)',
  'main/13-live-updates': 'Live banners — "Get ready for", delivery timer, reaction videos',
  'main/14-how-it-arrives': 'How it arrives — WhatsApp & email preview',
  'main/15-page-tweaks': 'Page extras — header logo, buttons, sample labels',
  'main/16-comparison': 'Comparison — a song vs ordinary gifts',
  'main/17-story': 'Story — "Before you buy another ordinary gift"',
  'main/18-proof-counter': 'Songs delivered counter',
  'main/19-faq': 'FAQ — questions and answers',
  'main/20-view-details': '"View full details" link',
  'main/99-shell-bottom': 'Page end (technical)',
  'site-footer': 'Footer (same on every page)',
  'theme-footer': 'Second footer (same on every page)',
};

export default function HomePage() {
  const [pageId, setPageId] = useState(undefined);
  useEffect(() => { api('/pages').then((d) => setPageId(d.items.find((p) => p.path === '/')?.pageId || null)); }, []);

  if (pageId === undefined) return <div className="ad-skel" style={{ height: 400 }} />;
  if (!pageId) return <Empty title="No home page found">Run the seed on the server (npm run seed in server/).</Empty>;
  return (
    <PageEditor
      key={pageId}
      pageId={pageId}
      home={{
        title: 'Home page',
        description: 'Everything on the front page of the website: words, photos, videos, songs, the order form and the price.',
        names: NAMES,
      }}
    />
  );
}
