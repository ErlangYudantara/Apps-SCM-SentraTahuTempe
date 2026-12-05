import { useContext } from 'react';
import AppContext from './appContextStore';

export default function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp harus digunakan di dalam AppProvider.');
  return context;
}
