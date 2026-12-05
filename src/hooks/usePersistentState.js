import { useEffect, useState } from 'react';

export default function usePersistentState(key, initialValue, migrate) {
  const [value, setValue] = useState(() => {
    try {
      const stored = window.localStorage.getItem(key);
      const restored = stored ? { ...initialValue, ...JSON.parse(stored) } : initialValue;
      return migrate ? migrate(restored, initialValue) : restored;
    } catch {
      return migrate ? migrate(initialValue, initialValue) : initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Continue with in-memory state if browser storage is unavailable.
    }
  }, [key, value]);

  return [value, setValue];
}
