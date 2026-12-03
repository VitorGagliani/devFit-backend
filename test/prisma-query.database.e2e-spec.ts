import { vi } from 'vitest';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe.skipIf(process.env.TEST_DATABASE !== '1')('Prisma query logging', () => {
  it('writes the SQL of an executed query to the console', async () => {
    const log = vi.spyOn(console, 'log');
    const prisma = new PrismaService();

    try {
      await prisma.$queryRaw`SELECT 1`;
      expect(log).toHaveBeenCalledWith(
        expect.stringContaining('prisma:query'),
        expect.stringContaining('SELECT 1'),
      );
    } finally {
      await prisma.$disconnect();
      log.mockRestore();
    }
  });
});
