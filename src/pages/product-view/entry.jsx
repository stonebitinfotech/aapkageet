import { createRoot } from 'react-dom/client';
import SiteChrome from '../../components/site/SiteChrome';
import ProductView from './ProductView';
import { siteData } from '../../lib/siteData';
import { trackViewContent } from '../../lib/metaPixel';

createRoot(document.getElementById('root')).render(<SiteChrome><ProductView /></SiteChrome>);
trackViewContent(siteData?.product);
