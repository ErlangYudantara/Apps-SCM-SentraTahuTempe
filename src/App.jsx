import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { useCallback, useEffect } from 'react';
import MainLayout from './components/layout/MainLayout';
import ToastContainer from './components/ui/ToastContainer';
import Dashboard from './pages/Dashboard';
import ModulePage from './pages/ModulePage';
import Settings from './pages/Settings';
import InventoryDetail from './pages/InventoryDetail';
import useNotifications from './hooks/useNotifications';
import { initialData, modules } from './data/mockData';
import AppProvider from './context/AppProvider';
import usePersistentState from './hooks/usePersistentState';
import { ensureStockTracking, recordStockChanges } from './utils/stockLedger';
import { RECIPE_VERSION, resetOperationalData } from './utils/resetOperationalData';

function Application() {
  const [data, setData] = usePersistentState('sentra-scm-data', initialData, resetOperationalData);
  const notifications = useNotifications();
  useEffect(() => {
    if (!data.operationalResetVersion || data.recipeCompositionVersion < RECIPE_VERSION) {
      setData((current) => resetOperationalData(current, initialData));
    }
  }, [data.operationalResetVersion, data.recipeCompositionVersion, setData]);
  useEffect(() => {
    if (!data.stockBaselineAt || !data.stockOpeningBalances || !Array.isArray(data.stockTransactions)) {
      setData((current) => ensureStockTracking(current));
    }
  }, [data.stockBaselineAt, data.stockOpeningBalances, data.stockTransactions, setData]);

  const commit = useCallback((updater, activityText, source = 'persediaan') => {
    const now = new Date();
    const operationId = `${now.getTime()}-${Math.random()}`;
    const activity = { id: operationId, text: activityText, time: new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(now) };
    setData((current) => {
      const next = updater(current);
      const stockTransactions = recordStockChanges(current, next, source, activityText, operationId, now);
      return {
        ...next,
        stockTransactions: [...(current.stockTransactions || []), ...stockTransactions],
        activities: [activity, ...(current.activities || [])].slice(0, 8),
      };
    });
  }, [setData]);
  return <AppProvider notify={notifications.notify}><>
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Dashboard data={data} />} />
        {Object.entries(modules).map(([key, config]) => <Route key={key} path={key === 'rencana' ? 'rencana-produksi' : key === 'monitoring' ? 'monitoring-produksi' : key} element={<ModulePage moduleKey={key} config={config} data={data} rows={data[key]} commit={commit} notify={notifications.notify} />} />)}
        <Route path="persediaan/:itemId" element={<InventoryDetail data={data} />} />
        <Route path="pengaturan" element={<Settings notify={notifications.notify} data={data} commit={commit} />} />
      </Route>
      <Route path="*" element={<Dashboard data={data} />} />
    </Routes>
    <ToastContainer toasts={notifications.toasts} onDismiss={notifications.dismiss} />
  </></AppProvider>;
}

export default function App() {
  return <BrowserRouter><Application /></BrowserRouter>;
}
