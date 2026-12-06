// The time, ticking once a second, for the Wii Menu's clock.
import { useEffect, useState } from 'react';

export const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
};
