const BUILT_IN = /built-?in|integrated|internal|facetime|내장|통합|easycamera|truevision|user facing/i;
const VIRTUAL = /virtual|obs|snap camera|droidcam|manycam|가상/i;

export function builtInCamera(devices: MediaDeviceInfo[]) {
  const real = devices.filter((device) => !VIRTUAL.test(device.label));
  return real.find((device) => BUILT_IN.test(device.label)) ?? real[0] ?? devices[0];
}

export async function listCameras() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((device) => device.kind === 'videoinput' && device.deviceId);
}
