import { useEffect, useState } from 'react';
import { readDevice, type Device } from '@/lib/device';

// 서버는 어떤 폰인지 모르므로 화면이 뜬 뒤에 알아낸다. 그 전에는 null.
export function useDevice() {
  const [device, setDevice] = useState<Device | null>(null);
  useEffect(() => setDevice(readDevice()), []);
  return device;
}
