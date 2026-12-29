import { useEffect, useState } from 'react';

/** Matches Tailwind's `md` breakpoint, so JS and utility classes agree. */
const PHONE_QUERY = '(max-width: 767px)';

export function useIsPhone(phoneQuery = PHONE_QUERY): boolean {
  const [isPhone, setIsPhone] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(phoneQuery).matches,
  );

  useEffect(() => {
    const query = window.matchMedia(phoneQuery);
    const sync = () => setIsPhone(query.matches);
    query.addEventListener('change', sync);
    sync();
    return () => query.removeEventListener('change', sync);
  }, [phoneQuery]);

  return isPhone;
}
