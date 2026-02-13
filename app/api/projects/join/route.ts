import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getBoardByInviteCode, isBoardMember, addBoardMember } from '@/lib/services/board.service';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { inviteCode } = body;

    if (!inviteCode || !inviteCode.trim()) {
      return NextResponse.json(
        { error: 'Invite code is required' },
        { status: 400 }
      );
    }

    const board = await getBoardByInviteCode(inviteCode.trim());
    if (!board) {
      return NextResponse.json(
        { error: 'Invalid invite code' },
        { status: 404 }
      );
    }

    const alreadyMember = await isBoardMember(board.id, session.user.id);
    if (alreadyMember) {
      return NextResponse.json(
        { error: 'You are already a member of this project', project: { id: board.id, slug: board.slug, name: board.name } },
        { status: 409 }
      );
    }

    await addBoardMember(board.id, session.user.id);

    return NextResponse.json({
      project: { id: board.id, slug: board.slug, name: board.name },
    });
  } catch (error) {
    console.error('Join project error:', error);
    return NextResponse.json(
      { error: 'Failed to join project' },
      { status: 500 }
    );
  }
}
