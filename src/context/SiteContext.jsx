import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const SiteContext = createContext(null);

const FALLBACK_SETTINGS = {
  businessName: 'Dumisani Mobiles',
  tagline: 'Premium smartphones, honestly presented.',
  whatsapp: '+263788579424',
  whatsappDigits: '263788579424',
  whatsappUrl: 'https://wa.me/263788579424',
  email: '',
  hours: 'Monday to Saturday, 9:00 – 18:00',
  instagram: '',
  facebook: '',
  announcement: '',
  currency: 'USD',
};

export function SiteProvider({ children }) {
  const [settings, setSettings] = useState(FALLBACK_SETTINGS);
  const [catalog, setCatalog] = useState(null);
  const [status, setStatus] = useState('loading');

  const load = useCallback(async () => {
    try {
      const [settingsRes, catalogRes] = await Promise.all([api('/settings'), api('/catalog')]);
      setSettings({ ...FALLBACK_SETTINGS, ...settingsRes.settings });
      setCatalog(catalogRes);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const value = useMemo(
    () => ({
      settings,
      catalog,
      status,
      refresh: load,
      counts: catalog?.counts || { iphone: 0, samsung: 0, other: 0, total: 0 },
    }),
    [settings, catalog, status, load],
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error('useSite must be used inside SiteProvider');
  return ctx;
}

export function useDocumentTitle(title) {
  const { settings } = useSite();
  useEffect(() => {
    const name = settings?.businessName || 'Dumisani Mobiles';
    document.title = title ? `${title} · ${name}` : `${name} — Premium iPhone & Samsung Showroom`;
  }, [title, settings?.businessName]);
}
