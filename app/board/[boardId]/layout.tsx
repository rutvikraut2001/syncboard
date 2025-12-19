'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/sidebar';
import { useUserStore } from '@/stores/user-store';

export default function BoardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const router = useRouter();
  const { isLoggedIn, boardId, setBoardId } = useUserStore();

  useEffect(() => {
    // Redirect to login if not logged in
    if (!isLoggedIn) {
      router.push('/');
      return;
    }

    // Update board ID if URL param differs
    const urlBoardId = params.boardId as string;
    if (urlBoardId && urlBoardId !== boardId) {
      setBoardId(urlBoardId);
    }
  }, [isLoggedIn, boardId, params.boardId, router, setBoardId]);

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-text-lunar">Redirecting to login...</div>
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
