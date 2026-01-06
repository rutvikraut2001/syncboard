import prisma from '../prisma';

export async function getUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      color: true,
      createdAt: true,
    },
  });
}

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      color: true,
      createdAt: true,
    },
  });
}

export async function updateUser(userId: string, data: { name?: string; avatar?: string; color?: string }) {
  return prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      avatar: true,
      color: true,
    },
  });
}

export async function getUserBoards(userId: string) {
  const memberships = await prisma.boardMember.findMany({
    where: { userId },
    include: {
      board: {
        select: {
          id: true,
          name: true,
          slug: true,
          keyPrefix: true,
          createdAt: true,
          _count: {
            select: { tasks: true, members: true },
          },
        },
      },
    },
    orderBy: { joinedAt: 'desc' },
  });

  return memberships.map((m) => ({
    ...m.board,
    role: m.role,
    joinedAt: m.joinedAt,
  }));
}

export async function getBoardMembers(boardId: string) {
  const members = await prisma.boardMember.findMany({
    where: { boardId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatar: true,
          color: true,
        },
      },
    },
    orderBy: { joinedAt: 'asc' },
  });

  return members.map((m) => ({
    ...m.user,
    role: m.role,
    joinedAt: m.joinedAt,
  }));
}
