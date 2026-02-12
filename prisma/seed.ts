import 'dotenv/config';
import { PrismaClient, TaskType, TaskPriority } from '../lib/generated/prisma';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Starting seed...');

  // Create demo user
  const hashedPassword = await bcrypt.hash('demo123', 12);

  const demoUser = await prisma.user.upsert({
    where: { email: 'demo@syncboard.app' },
    update: {},
    create: {
      email: 'demo@syncboard.app',
      name: 'Demo User',
      passwordHash: hashedPassword,
      color: '#6366f1',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=DemoUser',
    },
  });

  console.log('Created demo user:', demoUser.email);

  // Create demo board
  const demoBoard = await prisma.board.upsert({
    where: { slug: 'demo' },
    update: {},
    create: {
      name: 'Demo Board',
      slug: 'demo',
      keyPrefix: 'DEMO',
      ownerId: demoUser.id,
      taskCounter: 5,
      columns: {
        create: [
          { title: 'Backlog', color: '#64748b', position: 0, wip: null },
          { title: 'To Do', color: '#3b82f6', position: 1, wip: null },
          { title: 'In Progress', color: '#f59e0b', position: 2, wip: 5 },
          { title: 'In Review', color: '#8b5cf6', position: 3, wip: 3 },
          { title: 'Done', color: '#22c55e', position: 4, wip: null },
        ],
      },
      members: {
        create: {
          userId: demoUser.id,
          role: 'OWNER',
        },
      },
      labels: {
        create: [
          { name: 'bug', color: '#ef4444' },
          { name: 'feature', color: '#22c55e' },
          { name: 'enhancement', color: '#3b82f6' },
          { name: 'documentation', color: '#8b5cf6' },
          { name: 'performance', color: '#f59e0b' },
          { name: 'security', color: '#ec4899' },
          { name: 'infrastructure', color: '#64748b' },
        ],
      },
    },
    include: {
      columns: true,
      labels: true,
    },
  });

  console.log('Created demo board:', demoBoard.slug);

  // Get columns for task creation
  const columns = demoBoard.columns;
  const backlogCol = columns.find(c => c.title === 'Backlog')!;
  const todoCol = columns.find(c => c.title === 'To Do')!;
  const inProgressCol = columns.find(c => c.title === 'In Progress')!;
  const reviewCol = columns.find(c => c.title === 'In Review')!;
  const doneCol = columns.find(c => c.title === 'Done')!;

  // Create sample tasks
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  // Check if tasks already exist
  const existingTasks = await prisma.task.count({
    where: { boardId: demoBoard.id },
  });

  if (existingTasks === 0) {
    // Task 1: Done
    await prisma.task.create({
      data: {
        boardId: demoBoard.id,
        columnId: doneCol.id,
        key: 'DEMO-1',
        title: 'Setup project infrastructure',
        description: 'Configure build tools, linting, and CI/CD pipeline for the project',
        type: TaskType.TASK,
        priority: TaskPriority.HIGH,
        reporterId: demoUser.id,
        creatorId: demoUser.id,
        dueDate: yesterday,
        storyPoints: 5,
        subtasks: {
          create: [
            { title: 'Configure ESLint', completed: true, position: 0 },
            { title: 'Setup CI pipeline', completed: true, position: 1 },
            { title: 'Add deployment scripts', completed: true, position: 2 },
          ],
        },
        comments: {
          create: {
            authorId: demoUser.id,
            content: 'Project setup completed successfully!',
          },
        },
        history: {
          create: [
            {
              userId: demoUser.id,
              action: 'created',
              field: 'task',
              newValue: 'Setup project infrastructure',
            },
            {
              userId: demoUser.id,
              action: 'updated',
              field: 'status',
              oldValue: 'To Do',
              newValue: 'Done',
            },
          ],
        },
        watchers: {
          create: { userId: demoUser.id },
        },
      },
    });

    // Task 2: In Progress
    await prisma.task.create({
      data: {
        boardId: demoBoard.id,
        columnId: inProgressCol.id,
        key: 'DEMO-2',
        title: 'Implement user authentication',
        description: 'Add JWT-based authentication with login, register, and password reset functionality',
        type: TaskType.STORY,
        priority: TaskPriority.CRITICAL,
        reporterId: demoUser.id,
        creatorId: demoUser.id,
        dueDate: tomorrow,
        storyPoints: 8,
        subtasks: {
          create: [
            { title: 'Create login form', completed: true, position: 0 },
            { title: 'Implement JWT tokens', completed: true, position: 1 },
            { title: 'Add password reset', completed: false, position: 2 },
            { title: 'Write unit tests', completed: false, position: 3 },
          ],
        },
        history: {
          create: [
            {
              userId: demoUser.id,
              action: 'created',
              field: 'task',
              newValue: 'Implement user authentication',
            },
            {
              userId: demoUser.id,
              action: 'updated',
              field: 'status',
              oldValue: 'To Do',
              newValue: 'In Progress',
            },
          ],
        },
        watchers: {
          create: { userId: demoUser.id },
        },
      },
    });

    // Task 3: In Review
    await prisma.task.create({
      data: {
        boardId: demoBoard.id,
        columnId: reviewCol.id,
        key: 'DEMO-3',
        title: 'Fix memory leak in dashboard',
        description: 'Memory usage increases over time when dashboard is open. Investigate and fix the leak.',
        type: TaskType.BUG,
        priority: TaskPriority.HIGH,
        reporterId: demoUser.id,
        creatorId: demoUser.id,
        dueDate: now,
        storyPoints: 3,
        comments: {
          create: {
            authorId: demoUser.id,
            content: 'Found the issue - event listeners not being cleaned up properly',
          },
        },
        history: {
          create: {
            userId: demoUser.id,
            action: 'created',
            field: 'task',
            newValue: 'Fix memory leak in dashboard',
          },
        },
        watchers: {
          create: { userId: demoUser.id },
        },
      },
    });

    // Task 4: To Do
    await prisma.task.create({
      data: {
        boardId: demoBoard.id,
        columnId: todoCol.id,
        key: 'DEMO-4',
        title: 'Design system documentation',
        description: 'Create comprehensive documentation for the component library and design tokens',
        type: TaskType.TASK,
        priority: TaskPriority.MEDIUM,
        reporterId: demoUser.id,
        creatorId: demoUser.id,
        dueDate: nextWeek,
        storyPoints: 5,
        subtasks: {
          create: [
            { title: 'Document color palette', completed: false, position: 0 },
            { title: 'Document typography', completed: false, position: 1 },
            { title: 'Document components', completed: false, position: 2 },
          ],
        },
        history: {
          create: {
            userId: demoUser.id,
            action: 'created',
            field: 'task',
            newValue: 'Design system documentation',
          },
        },
        watchers: {
          create: { userId: demoUser.id },
        },
      },
    });

    // Task 5: Backlog
    await prisma.task.create({
      data: {
        boardId: demoBoard.id,
        columnId: backlogCol.id,
        key: 'DEMO-5',
        title: 'Implement real-time notifications',
        description: 'Add WebSocket-based notifications for task updates, mentions, and assignments',
        type: TaskType.STORY,
        priority: TaskPriority.LOW,
        reporterId: demoUser.id,
        creatorId: demoUser.id,
        storyPoints: 13,
        history: {
          create: {
            userId: demoUser.id,
            action: 'created',
            field: 'task',
            newValue: 'Implement real-time notifications',
          },
        },
        watchers: {
          create: { userId: demoUser.id },
        },
      },
    });

    console.log('Created 5 sample tasks');
  } else {
    console.log('Tasks already exist, skipping task creation');
  }

  console.log('Seed completed successfully!');
  console.log('\nDemo credentials:');
  console.log('  Email: demo@syncboard.app');
  console.log('  Password: demo123');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
