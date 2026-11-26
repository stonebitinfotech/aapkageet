import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { useUi } from '../components/ui';

/*
 * Load / edit / save one record.  id === "new" creates a new one.
 *   const { data, set, save, saving, errors, isNew, dirty } = useResource('/products', id, { title: '' })
 */
export function useResource(endpoint, id, empty, { listPath, name = 'Item', toForm = (x) => x, toApi = (x) => x } = {}) {
  const isNew = id === 'new';
  const navigate = useNavigate();
  const { toast } = useUi();
  const [data, setData] = useState(isNew ? empty : null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (isNew) { setData(empty); return; }
    api(`${endpoint}/${id}`).then((d) => setData(toForm(d))).catch((e) => { toast(e.message, 'error'); if (listPath) navigate(listPath); });
  }, [endpoint, id]); // eslint-disable-line react-hooks/exhaustive-deps

  // warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = useCallback((changes) => {
    setData((d) => ({ ...d, ...changes }));
    setDirty(true);
    setErrors((e) => { const n = { ...e }; Object.keys(changes).forEach((k) => delete n[k]); return n; });
  }, []);

  const save = useCallback(async () => {
    setSaving(true);
    setErrors({});
    try {
      const saved = await api(isNew ? endpoint : `${endpoint}/${id}`, { method: isNew ? 'POST' : 'PUT', body: toApi(data) });
      setDirty(false);
      toast(`${name} saved`);
      if (isNew && listPath) navigate(`${listPath}/${saved._id}`, { replace: true });
      else setData(toForm(saved));
      return saved;
    } catch (e) {
      setErrors(e.details || {});
      toast(e.message, 'error');
      return null;
    } finally {
      setSaving(false);
    }
  }, [data, endpoint, id, isNew, listPath, name, navigate, toApi, toForm, toast]);

  return { data, setData, set, save, saving, errors, isNew, dirty };
}
