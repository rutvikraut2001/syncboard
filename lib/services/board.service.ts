import prisma from '../prisma';
import { COLUMNS } from '../constants';
import { generateInviteCode } from '../invite-code';

export async function getBoardBySlug(slug: string) {
  return prisma.board.findUnique({
    where: { slug },
    include: {
      columns: {
        orderBy: { position: 'asc' },
      },
      tasks: {
        include: {
          subtasks: {
            orderBy: { position: 'asc' },
          },
          comments: {
            include: {
              author: {
                select: { id: true, name: true, avatar: true },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          history: {
            include: {
              user: {
                select: { id: true, name: true },
              },
            },
            orderBy: { createdAt: 'desc' },
          },
          watchers: {
            include: {
              user: {
                select: { id: true, name: true },
              },
            },
          },
          taskLabels: {
            include: {
              label: true,
            },
          },
          assignee: {
            select: { id: true, name: true, avatar: true, color: true },
          },
          reporter: {
            select: { id: true, name: true, avatar: true },
          },
        },
        orderBy: { position: 'asc' },
      },
      labels: true,
      members: {
        include: {
          user: {
            select: { id: true, name: true, email: true, avatar: true, color: true },
          },
        },
      },
    },
  });
}

export async function createBoard(data: {
  name: string;
  slug: string;
  keyPrefix: string;
  ownerId: string;
  description?: string;
}) {
  const inviteCode = generateInviteCode();

  const board = await prisma.board.create({
    data: {
      name: data.name,
      slug: data.slug,
      keyPrefix: data.keyPrefix,
      ownerId: data.ownerId,
      description: data.description,
      inviteCode,
      columns: {
        create: COLUMNS.map((col, index) => ({
          title: col.title,
          color: col.color,
          position: index,
          wip: col.wip,
        })),
      },
      members: {
        create: {
          userId: data.ownerId,
          role: 'OWNER',
        },
      },
    },
    include: {
      columns: true,
      members: true,
    },
  });

  return board;
}

export async function getOrCreateDefaultBoard(userId: string) {
  // Check if demo board exists
  let board = await prisma.board.findUnique({
    where: { slug: 'demo' },
  });

  if (!board) {
    // Create demo board
    board = await prisma.board.create({
      data: {
        name: 'Demo Board',
        slug: 'demo',
        keyPrefix: 'DEMO',
        ownerId: userId,
        columns: {
          create: COLUMNS.map((col, index) => ({
            title: col.title,
            color: col.color,
            position: index,
            wip: col.wip,
          })),
        },
      },
    });
  }

  // Ensure user is a member
  const membership = await prisma.boardMember.findUnique({
    where: {
      boardId_userId: {
        boardId: board.id,
        userId,
      },
    },
  });

  if (!membership) {
    await prisma.boardMember.create({
      data: {
        boardId: board.id,
        userId,
        role: board.ownerId === userId ? 'OWNER' : 'MEMBER',
      },
    });
  }

  return board;
}

export async function addBoardMember(boardId: string, userId: string, role: 'MEMBER' | 'ADMIN' | 'VIEWER' = 'MEMBER') {
  return prisma.boardMember.upsert({
    where: {
      boardId_userId: { boardId, userId },
    },
    update: { role },
    create: {
      boardId,
      userId,
      role,
    },
  });
}

export async function incrementTaskCounter(boardId: string) {
  const board = await prisma.board.update({
    where: { id: boardId },
    data: { taskCounter: { increment: 1 } },
  });
  return board.taskCounter;
}

export async function getUserProjects(userId: string) {
  return prisma.board.findMany({
    where: {
      members: {
        some: { userId },
      },
    },
    include: {
      owner: {
        select: { id: true, name: true, avatar: true },
      },
      _count: {
        select: { tasks: true, members: true },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getBoardByInviteCode(code: string) {
  return prisma.board.findUnique({
    where: { inviteCode: code },
  });
}

export async function isBoardMember(boardId: string, userId: string) {
  const member = await prisma.boardMember.findUnique({
    where: {
      boardId_userId: { boardId, userId },
    },
  });
  return !!member;
}

export async function regenerateInviteCode(boardId: string) {
  const newCode = generateInviteCode();
  return prisma.board.update({
    where: { id: boardId },
    data: { inviteCode: newCode },
    select: { inviteCode: true },
  });
}
