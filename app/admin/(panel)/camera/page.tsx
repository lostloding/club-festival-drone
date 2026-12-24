import type { Metadata } from 'next';
import { CameraPanel } from '@/components/camera/camera-panel';

export const metadata: Metadata = { title: '카메라 인식' };

export default function CameraPage() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold">카메라 인식</h1>
      <CameraPanel />
    </>
  );
}
