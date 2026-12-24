import type { Metadata } from 'next';
import { pageTitle } from '@/components/ui';
import { CameraPanel } from '@/components/camera/camera-panel';

export const metadata: Metadata = { title: '카메라 인식' };

export default function CameraPage() {
  return (
    <>
      <h1 className={`mt-4 mb-5 ${pageTitle}`}>카메라 인식</h1>
      <CameraPanel />
    </>
  );
}
