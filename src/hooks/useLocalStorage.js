import { useState, useEffect } from 'react';

export function useLocalStorage(key, initialValueFactory) {
  const [value, setValue] = useState(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) {
        return JSON.parse(raw);
      }
    } catch {
      // Fallback to initial value if LocalStorage is unreadable or corrupted
    }
    return typeof initialValueFactory === 'function' ? initialValueFactory() : initialValueFactory;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [key, value]);

  return [value, setValue];
}
