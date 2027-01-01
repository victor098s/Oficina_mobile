import React, { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { apiInvoke, loadApiConfiguration } from '../api/client';
import { getTheme } from '../theme';

const AppCtx = createContext(null);

const emptyData = {
  clients: [],
  vehicles: [],
  appointments: [],
  tasks: [],
  dashboard: { clients: 0, vehicles: 0, appointments: 0, openTasks: 0, upcoming: [], orders: [], paymentNotes: [], revenue: [] },
  settings: { theme: 'dark', nome_oficina: 'Oficina JR' },
};

function normalizeSettings(settings = {}) {
  return {
    ...settings,
    endereco: settings.endereco || settings.endereco_oficina || '',
    whatsapp: settings.whatsapp || settings.whatsapp_oficina || '',
    instagram: settings.instagram || settings.instagram_oficina || '',
  };
}

export function AppProvider({ children }) {
  const [data, setData] = useState(emptyData);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const noticeTimer = useRef(null);

  const flash = useCallback((msg, type = 'success') => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setNotice({ msg, type });
    noticeTimer.current = setTimeout(() => setNotice(null), 3200);
  }, []);

  useEffect(() => () => { if (noticeTimer.current) clearTimeout(noticeTimer.current); }, []);

  const refresh = useCallback(async (opts = {}) => {
    if (opts.refreshing) setRefreshing(true);
    if (!opts.silent) setError('');
    try {
      const d = await apiInvoke('init');
      setData({
        clients: d.clients || [],
        vehicles: d.vehicles || [],
        appointments: d.appointments || [],
        tasks: d.tasks || [],
        dashboard: d.dashboard || emptyData.dashboard,
        settings: normalizeSettings({ ...emptyData.settings, ...(d.settings || {}) }),
      });
      setError('');
      return d;
    } catch (e) {
      const msg = e.message || 'Falha ao carregar dados.';
      // Avoid flicker: only surface blocking error when we have no data yet.
      setError((prev) => {
        if (opts.silent && prev) return prev;
        return msg;
      });
      if (!opts.silent && !opts.suppressFlash) flash(msg, 'error');
      return null;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [flash]);

  useEffect(() => {
    let active = true;

    loadApiConfiguration()
      .then(() => apiInvoke('init'))
      .then((d) => {
        if (!active) return;
        setData({
          clients: d.clients || [],
          vehicles: d.vehicles || [],
          appointments: d.appointments || [],
          tasks: d.tasks || [],
          dashboard: d.dashboard || emptyData.dashboard,
          settings: normalizeSettings({ ...emptyData.settings, ...(d.settings || {}) }),
        });
        setError('');
      })
      .catch((e) => {
        if (active) setError(e.message || 'Falha ao carregar dados.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  const invoke = useCallback(async (action, payload = {}, opts = {}) => {
    const result = await apiInvoke(action, payload);
    if (opts.refresh !== false) await refresh({ silent: true, suppressFlash: true });
    if (opts.successMessage) flash(opts.successMessage, 'success');
    return result;
  }, [refresh, flash]);

  const themeName = data?.settings?.theme === 'light' ? 'light' : 'dark';
  const theme = useMemo(() => getTheme(themeName), [themeName]);

  const value = useMemo(() => ({
    data, loading, refreshing, error, setError, notice, flash, refresh, invoke, theme, themeName,
  }), [data, loading, refreshing, error, notice, flash, refresh, invoke, theme, themeName]);

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
