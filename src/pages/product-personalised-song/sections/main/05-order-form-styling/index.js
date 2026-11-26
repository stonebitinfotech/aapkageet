import markup from './markup.html?raw';
import { buildSection } from '../../../../../lib/buildSection';

const styles = import.meta.glob('./styles/*.css', { query: '?raw', import: 'default', eager: true });
const scripts = import.meta.glob('./scripts/*.js', { query: '?raw', import: 'default', eager: true });

export default buildSection(markup, styles, scripts, 'main/05-order-form-styling');
