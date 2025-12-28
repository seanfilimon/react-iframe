export interface Device {
  id: string;
  name: string;
  width: number;
  height: number;
  type: 'mobile' | 'tablet' | 'desktop';
}

export const DEVICES: Device[] = [
  { id: 'iphone-se', name: 'iPhone SE', width: 375, height: 667, type: 'mobile' },
  { id: 'iphone-12-pro', name: 'iPhone 12 Pro', width: 390, height: 844, type: 'mobile' },
  { id: 'pixel-5', name: 'Pixel 5', width: 393, height: 851, type: 'mobile' },
  { id: 'ipad-mini', name: 'iPad Mini', width: 768, height: 1024, type: 'tablet' },
  { id: 'ipad-air', name: 'iPad Air', width: 820, height: 1180, type: 'tablet' },
  { id: 'ipad-pro', name: 'iPad Pro', width: 1024, height: 1366, type: 'tablet' },
  { id: 'macbook-air', name: 'MacBook Air', width: 1280, height: 832, type: 'desktop' },
  { id: 'macbook-pro', name: 'MacBook Pro', width: 1440, height: 900, type: 'desktop' },
  { id: 'desktop-1080p', name: 'Desktop 1080p', width: 1920, height: 1080, type: 'desktop' },
  { id: 'desktop-4k', name: 'Desktop 4k', width: 3840, height: 2160, type: 'desktop' },
];

export const DEFAULT_DEVICE = DEVICES.find(d => d.id === 'desktop-1080p')!;

export const getDeviceById = (id: string): Device | undefined => {
    return DEVICES.find(d => d.id === id);
};
