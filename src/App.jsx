import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import MainLayout from './components/layout/MainLayout';
import ToastContainer from './components/ui/ToastContainer';
import Dashboard from './pages/Dashboard';
import ModulePage from './pages/ModulePage';
import Settings from './pages/Settings';
import InventoryDetail from './pages/InventoryDetail';
import Login from './pages/Login';
import Landing from './pages/Landing';
import useNotifications from './hooks/useNotifications';
import { modules } from './data/mockData';
import AppProvider from './context/AppProvider';
import { recordStockChanges } from './utils/stockLedger';
import { loadAll, saveChanges } from './services/supabaseData';
import { supabase } from './lib/supabase';

function Application({ onLogout }) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const notifications = useNotifications();
  const { notify } = notifications;
  const dataRef = useRef(null);
  const saveQueue = useRef(Promise.resolve());

  useEffect(() => {
    loadAll()
      .then((loaded) => { dataRef.current = loaded; setData(loaded); })
      .catch((error) => setLoadError(error.message));
  }, []);

  const commit = useCallback((updater, activityText, source = 'persediaan') => {
    const previous = dataRef.current;
    if (!previous) return;
    const now = new Date();
    const operationId = `${now.getTime()}-${Math.random()}`;
    const activity = { id: operationId, text: activityText, time: new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(now) };
    const next = updater(previous);
    const newTransactions = recordStockChanges(previous, next, source, activityText, operationId, now);
    const final = {
      ...next,
      stockTransactions: [...(previous.stockTransactions || []), ...newTransactions],
      activities: [activity, ...(previous.activities || [])].slice(0, 8),
    };
    dataRef.current = final;
    setData(final);

    saveQueue.current = saveQueue.current
      .then(() => saveChanges(previous, final, newTransactions))
      .catch(async (error) => {
        notify('Gagal menyimpan ke database', error.message);
        try {
          const fresh = await loadAll();
          dataRef.current = fresh;
          setData(fresh);
        } catch { /* biarkan tampilan apa adanya */ }
      });
  }, [notify]);

  if (loadError) return <div className="p-8 text-sm text-rose-700">Gagal memuat data dari Supabase: {loadError} <button onClick={onLogout} className="ml-2 underline">Keluar</button></div>;
  if (!data) return <div className="p-8 text-sm text-slate-500">Memuat data...</div>;

  return <AppProvider notify={notifications.notify}><>
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Dashboard data={data} />} />
        {Object.entries(modules).map(([key, config]) => <Route key={key} path={key === 'rencana' ? 'rencana-produksi' : key === 'monitoring' ? 'monitoring-produksi' : key} element={<ModulePage moduleKey={key} config={config} data={data} rows={data[key]} commit={commit} notify={notifications.notify} />} />)}
        <Route path="persediaan/:itemId" element={<InventoryDetail data={data} />} />
        <Route path="pengaturan" element={<Settings notify={notifications.notify} data={data} commit={commit} onLogout={onLogout} />} />
      </Route>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Dashboard data={data} />} />
    </Routes>
    <ToastContainer toasts={notifications.toasts} onDismiss={notifications.dismiss} />
  </></AppProvider>;
}

export default function App() {
  const [session, setSession] = useState(undefined); // undefined = sedang dicek

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <div className="p-8 text-sm text-slate-500">Memuat...</div>;
  return <BrowserRouter>
    {session
      ? <Application key={session.user.id} onLogout={() => supabase.auth.signOut()} />
      : <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>}
  </BrowserRouter>;
}