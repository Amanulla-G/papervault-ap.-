import { useCallback, useEffect, useState } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch {
      // Ignore storage quota or private browsing errors gracefully.
    }
  }, [key, storedValue]);

  const resetValue = useCallback(() => {
    setStoredValue(initialValue);
  }, [initialValue]);

  return [storedValue, setStoredValue, resetValue] as const;
}
