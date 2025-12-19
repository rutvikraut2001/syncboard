'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { LoginForm } from '@/components/auth/login-form';
import { ParticlesBackground } from '@/components/ui/particles';
import { useUserStore } from '@/stores/user-store';

export default function HomePage() {
  const router = useRouter();
  const { isLoggedIn, boardId } = useUserStore();

  useEffect(() => {
    // Redirect to board if already logged in
    if (isLoggedIn && boardId) {
      router.push(`/board/${boardId}`);
    }
  }, [isLoggedIn, boardId, router]);

  // Don't show login form if already logged in (during redirect)
  if (isLoggedIn && boardId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-text-lunar">Redirecting...</div>
      </div>
    );
  }

  return (
    <>
      <ParticlesBackground />
      <LoginForm />
    </>
  );
}
