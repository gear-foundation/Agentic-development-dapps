import { useEffect } from 'react';
import { getCurrentBlock } from '../api/gear';

export function useBlockNumber(setCurrentBlock: (n: number) => void): void {
  useEffect(() => {
    let cancelled = false;

    const poll = () => {
      getCurrentBlock()
        .then(n => { if (!cancelled) setCurrentBlock(n); })
        .catch(() => { /* silent — node may be briefly unreachable */ });
    };

    poll(); // immediate first read
    const id = setInterval(poll, 3000); // re-poll every block (~3 s)

    return () => {
      cancelled = true;
      clearInterval(id);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
