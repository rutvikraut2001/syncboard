import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { regenerateInviteCode } from '@/lib/services/board.service';

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { projectId } = await params;

    const board = await prisma.board.findUnique({
      where: { id: projectId },
      select: { ownerId: true },
    });

    if (!board) {
      return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    }

    if (board.ownerId !== session.user.id) {
      return NextResponse.json({ error: 'Only the project owner can regenerate the invite code' }, { status: 403 });
    }

    const result = await regenerateInviteCode(projectId);
    return NextResponse.json({ inviteCode: result.inviteCode });
  } catch (error) {
    console.error('Regenerate invite code error:', error);
    return NextResponse.json(
      { error: 'Failed to regenerate invite code' },
      { status: 500 }
    );
  }
}
