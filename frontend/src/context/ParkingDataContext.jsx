import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';

const ParkingDataContext = createContext(null);

export function ParkingDataProvider({ children }) {
  const [summary, setSummary] = useState(null);
  const [areas, setAreas] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async (signal) => {
    const [summaryResponse, areasResponse, slotsResponse] = await Promise.all([
      api.get('/dashboard/summary/', { signal }),
      api.get('/parking-areas/', { signal }),
      api.get('/parking-slots/', { signal }),
    ]);
    setSummary(summaryResponse.data);
    setAreas(areasResponse.data);
    setSlots(slotsResponse.data);
    setError('');
  }, []);

  useEffect(() => {
    let active = true;
    let timer;
    let controller;
    async function poll() {
      controller = new AbortController();
      try { await refresh(controller.signal); }
      catch (err) { if (active && err.name !== 'CanceledError' && err.name !== 'AbortError') setError('Parking data is temporarily unavailable. Retrying automatically.'); }
      finally {
        if (active) {
          setLoading(false);
          timer = window.setTimeout(poll, 5000);
        }
      }
    }
    poll();
    return () => { active = false; window.clearTimeout(timer); controller?.abort(); };
  }, [refresh]);

  const value = useMemo(() => ({ summary, areas, slots, loading, error, refresh }), [summary, areas, slots, loading, error, refresh]);
  return <ParkingDataContext.Provider value={value}>{children}</ParkingDataContext.Provider>;
}

export function useParkingData() {
  const value = useContext(ParkingDataContext);
  if (!value) throw new Error('useParkingData must be used inside ParkingDataProvider');
  return value;
}
