import { useCallback, useEffect, useRef, useState } from 'react';
import { PriceSnapshot } from './priceData';
import { LoadResult, loadPrices, readCachedPrices } from './priceLoader';

// v1.9.2: prices for the Invest screens. Shows the saved copy at once, then fetches
// the sheet once per mount; refresh() fetches again.
export function usePrices(): {
  data: PriceSnapshot | null;
  loading: boolean;
  error: LoadResult['error'];
  fromCache: boolean;
  refresh: () => void;
} {
  const [data, setData] = useState<PriceSnapshot | null>(() => readCachedPrices());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<LoadResult['error']>(null);
  const [fromCache, setFromCache] = useState(data !== null);
  const alive = useRef(true);

  const refresh = useCallback(() => {
    setLoading(true);
    loadPrices().then(r => {
      if (!alive.current) return;
      if (r.data) setData(r.data);
      setError(r.error);
      setFromCache(r.fromCache);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    alive.current = true;
    refresh();
    return () => { alive.current = false; };
  }, [refresh]);

  return { data, loading, error, fromCache, refresh };
}
