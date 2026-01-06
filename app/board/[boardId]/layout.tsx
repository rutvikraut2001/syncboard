'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Sidebar } from '@/components/layout/sidebar';
import { useUserStore } from '@/stores/user-store';

export default function BoardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const router = useRouter();
  const { data: session, status } = useSession();
  const { boardId, setBoardId, login } = useUserStore();
  const [isReady, setIsReady] = useState(false);

  // Handle authentication and board setup
  useEffect(() => {
    const urlBoardId = params.boardId as string;

    // Wait for session to be determined
    if (status === 'loading') return;

    // Redirect if not authenticated
    if (status === 'unauthenticated') {
      router.replace('/login');
      return;
    }

    // Session is authenticated - set up the board
    if (status === 'authenticated' && session?.user) {
      // Update board ID if URL param differs
      if (urlBoardId && urlBoardId !== boardId) {
        setBoardId(urlBoardId);
      }

      // Sync NextAuth session with Zustand store
      if (session.user.name && urlBoardId) {
        login(session.user.name, urlBoardId);
      }

      setIsReady(true);
    }
  }, [status, session, boardId, params.boardId, router, setBoardId, login]);

  // Show loading while checking session or setting up
  if (status === 'loading' || !isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-nebula-void">
        <div className="text-text-lunar">
          {status === 'loading' ? 'Loading...' : 'Setting up board...'}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-nebula-void">
      <Sidebar />
      <main className="ml-16">{children}</main>
    </div>
  );
}
