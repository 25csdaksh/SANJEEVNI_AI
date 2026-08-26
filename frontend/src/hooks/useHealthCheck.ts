import { useState, useEffect, useCallback } from 'react';
import { getHealthStatus } from '../services/health.service';
import { HealthStatus } from '../types';

export interface UseHealthCheckReturn {
  status: HealthStatus | null;
  loading: boolean;
  error: string | null;
  checkHealth: () => Promise<void>;
}

export function useHealthCheck(): UseHealthCheckReturn {
  const [status, setStatus] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHealthStatus();
      setStatus(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Unable to connect to backend server');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return { status, loading, error, checkHealth };
}
