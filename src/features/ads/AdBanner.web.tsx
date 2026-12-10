import type React from 'react';

interface AdBannerProps {
  visible: boolean;
  canRequestAds: boolean;
  backgroundColor?: string;
}

/** No ads on web — render nothing so the board gets the full screen height. */
export const AdBanner: React.FC<AdBannerProps> = () => null;
