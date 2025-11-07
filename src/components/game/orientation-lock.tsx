'use client';
import { RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';

export function OrientationLock() {
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const handleOrientationChange = () => {
      // We are only interested in portrait mode on mobile-sized screens
      const isMobile = window.innerWidth < 768; 
      setIsPortrait(isMobile && window.innerHeight > window.innerWidth);
    };

    // Initial check
    handleOrientationChange();

    // Listen for resize and orientation changes
    window.addEventListener('resize', handleOrientationChange);
    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('resize', handleOrientationChange);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  if (!isPortrait) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-background text-foreground md:hidden">
      <div className="flex flex-col items-center gap-4 text-center p-8">
        <RotateCw className="h-12 w-12 animate-spin" />
        <h2 className="text-2xl font-bold font-headline">Vire o seu dispositivo</h2>
        <p className="text-muted-foreground">
          Para a melhor experiência, por favor, jogue no modo paisagem (horizontal).
        </p>
      </div>
    </div>
  );
}
