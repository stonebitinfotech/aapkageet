import { createRoot } from 'react-dom/client';
import SiteChrome from '../../components/site/SiteChrome';
import ProductView from './ProductView';

createRoot(document.getElementById('root')).render(<SiteChrome><ProductView /></SiteChrome>);
