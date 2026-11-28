import { useCallback, useEffect, useState } from 'react';
import Icon from './Icon';
import { Field, Modal, useUi } from './ui';
import { api, query, upload } from '../lib/api';

const isImage = (m) => /^image\//.test(m.mimeType || '') || /\.(png|jpe?g|webp|gif|svg|ico)$/i.test(m.url);
const isVideo = (m) => /^video\//.test(m.mimeType || '') || /\.(mp4|webm)$/i.test(m.url);
const isAudio = (m) => /^audio\//.test(m.mimeType || '') || /\.(mp3|m4a)$/i.test(m.url);
const KINDS = {
  image: { test: isImage, accept: 'image/*,.ico', name: 'images' },
  video: { test: isVideo, accept: 'video/mp4,video/webm', name: 'videos' },
  audio: { test: isAudio, accept: 'audio/mpeg', name: 'audio files' },
};

export function MediaThumb({ item }) {
  if (isImage(item)) return <img src={item.url} alt={item.alt || ''} loading="lazy" />;
  if (isVideo(item)) return <video src={item.url} muted preload="metadata" />;
  return <span style={{ fontWeight: 700, color: 'var(--mute)' }}>{(item.url.split('.').pop() || 'file').toUpperCase()}</span>;
}

/* Drop zone + file input */
export function UploadZone({ onUploaded, accept = 'image/*,video/mp4,video/webm,audio/mpeg,application/pdf,.ico' }) {
  const { toast } = useUi();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  async function send(files) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const { items } = await upload(files);
      toast(`${items.length} file${items.length > 1 ? 's' : ''} uploaded`);
      onUploaded?.(items);
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  }
  return (
    <label className={`ad-drop${over ? ' over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); send(e.dataTransfer.files); }}>
      <Icon name="upload" size={26} />
      <b>{busy ? 'Uploading…' : 'Drop files here or click to upload'}</b>
      <span className="faint">Images, MP4/WebM, MP3, PDF · up to 25 MB each</span>
      <input type="file" multiple accept={accept} hidden onChange={(e) => send(e.target.files)} disabled={busy} />
    </label>
  );
}

/* Modal to pick (or upload) a file from the media library */
export function MediaPicker({ onSelect, onClose, kind = 'image' }) {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const load = useCallback(() => api(`/media${query({ q, limit: 60, sort: 'createdAt', order: 'desc' })}`).then((d) => setItems(d.items)), [q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const only = KINDS[kind];
  const list = only ? items.filter(only.test) : items;
  return (
    <Modal title="Media library" onClose={onClose} wide>
      <div className="ad-form">
        <UploadZone accept={only?.accept} onUploaded={(up) => (up.length === 1 ? onSelect(up[0].url) : load())} />
        <input className="ad-input" type="search" placeholder="Search files…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="ad-media">
          {list.map((m) => (
            <button key={m._id} type="button" className="ad-media-item" onClick={() => onSelect(m.url)} title={m.originalName}>
              <div className="ph"><MediaThumb item={m} /></div>
              <span>{m.originalName}</span>
            </button>
          ))}
        </div>
        {!list.length && <p className="muted" style={{ textAlign: 'center' }}>No {only?.name || 'files'} yet — upload one above.</p>}
      </div>
    </Modal>
  );
}

/* Image / video / audio URL field with preview, library picker and manual URL */
export function MediaField({ label, value, onChange, hint, kind = 'image' }) {
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} hint={hint}>
      {(id) => (
        <div className="ad-image-field">
          {kind === 'video'
            ? <video key={value} className="preview" src={value || undefined} muted playsInline preload="metadata" controls={!!value} />
            : kind === 'image' && <div className="preview" style={{ backgroundImage: value ? `url("${value}")` : undefined }} />}
          <div style={{ flex: 1, minWidth: 200, display: 'grid', gap: 8 }}>
            <input id={id} className="ad-input" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="/uploads/… or /assets/…" />
            {kind === 'audio' && value && <audio key={value} src={value} controls preload="none" style={{ width: '100%' }} />}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}><Icon name="media" /> Choose / upload</button>
              {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange('')}>Remove</button>}
            </div>
          </div>
          {open && <MediaPicker kind={kind} onClose={() => setOpen(false)} onSelect={(url) => { onChange(url); setOpen(false); }} />}
        </div>
      )}
    </Field>
  );
}

export const ImageField = (props) => <MediaField {...props} kind="image" />;
