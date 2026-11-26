import { useEffect, useRef, useState } from 'react';
import { MediaPicker } from './Media';

/* Simple rich-text editor (bold, headings, lists, links, images) with an HTML source view. */
const TOOLS = [
  ['B', 'bold', 'Bold'], ['I', 'italic', 'Italic'], ['U', 'underline', 'Underline'],
  ['H2', 'formatBlock:h2', 'Heading'], ['H3', 'formatBlock:h3', 'Sub-heading'], ['¶', 'formatBlock:p', 'Paragraph'],
  ['• List', 'insertUnorderedList', 'Bulleted list'], ['1. List', 'insertOrderedList', 'Numbered list'], ['❝', 'formatBlock:blockquote', 'Quote'],
];

export default function RichText({ value, onChange }) {
  const area = useRef(null);
  const [source, setSource] = useState(false);
  const [picker, setPicker] = useState(false);

  useEffect(() => {
    if (area.current && !source && area.current.innerHTML !== (value || '')) area.current.innerHTML = value || '';
  }, [value, source]);

  const run = (cmd) => {
    const [name, arg] = cmd.split(':');
    area.current.focus();
    document.execCommand(name, false, arg ? `<${arg}>` : undefined);
    onChange(area.current.innerHTML);
  };
  const link = () => {
    const url = window.prompt('Link address (https://… or /page)');
    if (!url) return;
    area.current.focus();
    document.execCommand('createLink', false, url);
    onChange(area.current.innerHTML);
  };

  return (
    <div className="ad-rte">
      <div className="ad-rte-bar">
        {!source && TOOLS.map(([label, cmd, title]) => (
          <button key={cmd} type="button" title={title} onMouseDown={(e) => { e.preventDefault(); run(cmd); }}>{label}</button>
        ))}
        {!source && <button type="button" title="Link" onMouseDown={(e) => { e.preventDefault(); link(); }}>Link</button>}
        {!source && <button type="button" title="Image" onMouseDown={(e) => { e.preventDefault(); setPicker(true); }}>Image</button>}
        <button type="button" className={source ? 'on' : ''} style={{ marginLeft: 'auto' }} onClick={() => setSource((s) => !s)}>{source ? 'Visual' : 'HTML'}</button>
      </div>
      {source
        ? <textarea value={value || ''} onChange={(e) => onChange(e.target.value)} spellCheck={false} aria-label="HTML source" />
        : <div ref={area} className="ad-rte-area" contentEditable suppressContentEditableWarning onInput={(e) => onChange(e.currentTarget.innerHTML)} />}
      {picker && (
        <MediaPicker onClose={() => setPicker(false)} onSelect={(url) => {
          setPicker(false);
          area.current.focus();
          document.execCommand('insertImage', false, url);
          onChange(area.current.innerHTML);
        }} />
      )}
    </div>
  );
}
