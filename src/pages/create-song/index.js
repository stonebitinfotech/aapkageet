/* /create-song — the 7-step song order form, on its own page. Every "Create song" button on the
 * home page links here; what was already picked there comes along in the address
 * (?rel=wife&name=Priya&occasion=Birthday). */
import songForm from './sections/01-song-form';

const nodes = [
  { tag: 'main', attrs: { id: 'MainContent', role: 'main' }, section: songForm },
];

export default { id: 'create-song', nodes };
