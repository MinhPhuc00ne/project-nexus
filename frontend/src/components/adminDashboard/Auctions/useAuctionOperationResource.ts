import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../contexts/AuthContext';
import { toUserErrorMessage, UserFacingError } from '../../../lib/apiErrors';

export function useAuctionOperationResource<T>(
  load: () => Promise<T[]>,
  refreshKey: number,
  realtimeConnected = false,
) {
  const { t } = useTranslation('admin');
  const { token } = useAuth();
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const busy = useRef(false);
  const mounted = useRef(false);
  const loadedScope = useRef<{ load: typeof load; token: typeof token } | null>(null);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    let active = true;
    const initialLoad = loadedScope.current?.load !== load || loadedScope.current?.token !== token;
    // Background updates keep the current content and controls in place.
    setLoading(initialLoad);
    if (initialLoad) setError('');
    void load()
      .then((result) => {
        if (!Array.isArray(result))
          throw new UserFacingError(t('auctions.operationResource.invalidData'));
        if (active) {
          loadedScope.current = { load, token };
          setRows(result);
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (active) setError(toUserErrorMessage(cause, t('auctions.operationResource.loadError')));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load, refreshKey, revision, token, t]);
  useEffect(() => {
    if (realtimeConnected) return;
    const timer = setInterval(() => {
      if (!busy.current) setRevision((value) => value + 1);
    }, 15_000);
    return () => clearInterval(timer);
  }, [realtimeConnected]);

  async function run(action: () => Promise<unknown>) {
    if (busy.current) return false;
    busy.current = true;
    setPending(true);
    setActionError('');
    setNotice('');
    try {
      await action();
      if (!mounted.current) return false;
      setNotice(t('auctions.operationResource.successNotice'));
      return true;
    } catch (cause) {
      if (mounted.current)
        setActionError(
          `${toUserErrorMessage(cause, t('auctions.operationResource.actionErrorFallback'))} ${t('auctions.operationResource.actionErrorSuffix')}`,
        );
      return false;
    } finally {
      busy.current = false;
      if (mounted.current) {
        setPending(false);
        setRevision((value) => value + 1);
      }
    }
  }
  return {
    rows,
    loading,
    pending,
    error,
    actionError,
    notice,
    run,
    refresh: () => setRevision((value) => value + 1),
  };
}
