import { useEffect, useState } from 'react';
import { isOnline, subscribeOnline } from '@/lib/offline/network';

export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState<boolean>(isOnline());
  useEffect(() => {
    setOnline(isOnline());
    return subscribeOnline(setOnline);
  }, []);
  return online;
}
