import { useCallback, useEffect, useRef, useState } from 'react';
import { PriceSnapshot } from './priceData';
import { LoadResult, requestPrices, readCachedPrices } from './priceLoader';

// v1.9.3: prices for the Invest screens. Shows the saved copy at once, then fetches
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

  const load = useCallback((force: boolean) => {
    setLoading(true);
    requestPrices(force).then(r => {
      if (!alive.current) return;
      if (r.data) setData(r.data);
      setError(r.error);
      setFromCache(r.fromCache);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    alive.current = true;
    load(false);
    return () => { alive.current = false; };
  }, [load]);

  const refresh = useCallback(() => load(true), [load]);

  return { data, loading, error, fromCache, refresh };
}
