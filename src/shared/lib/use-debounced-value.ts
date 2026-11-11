import { useEffect, useState } from 'react';

/** 값이 delay(ms) 동안 바뀌지 않으면 그 값을 돌려준다. 입력마다 서버를 부르지 않으려고 쓴다 */
export function useDebouncedValue<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
