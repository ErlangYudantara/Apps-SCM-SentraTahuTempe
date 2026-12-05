import { useCallback, useState } from 'react';

export default function useNotifications() {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((items) => items.filter((item) => item.id !== id)), []);
  const notify = useCallback((title, message = '') => {
    const id = Date.now() + Math.random();
    setToasts((items) => [...items, { id, title, message }]);
    window.setTimeout(() => dismiss(id), 3500);
  }, [dismiss]);
  return { toasts, dismiss, notify };
}
