import { useState } from 'react';
import AppContext from './appContextStore';
import usePersistentState from '../hooks/usePersistentState';

const INITIAL_NOTIFICATIONS = [];

export default function AppProvider({ children, notify }) {
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [userProfile, setUserProfile] = usePersistentState('sentra-profile', {
    name: 'Admin SENTRA', email: 'admin@sentrascm.id', role: 'Administrator', initials: 'AS',
    factory: 'Sentra Produksi Tempe Tahu Berkualitas Tanjung Barat',
    address: 'Jl. Seratus / Jl. Sonton No. 3, 3, Lenteng Agung, Jagakarsa, Jakarta Selatan, DKI Jakarta.',
  });
  const markAllNotificationsRead = () => setNotifications((items) => items.map((item) => ({ ...item, read: true })));
  return <AppContext.Provider value={{ notifications, markAllNotificationsRead, userProfile, setUserProfile, showToast: notify }}>{children}</AppContext.Provider>;
}
