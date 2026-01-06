'use client';

import { ParticlesBackground } from '@/components/ui/particles';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-nebula-deep flex items-center justify-center relative overflow-hidden">
      <ParticlesBackground />
      <div className="relative z-10 w-full max-w-md px-4">
        {children}
      </div>
    </div>
  );
}
