import { prisma } from '../src/lib/prisma';
import { ensureSeed } from '../src/services/seed.service';

ensureSeed()
  .then((result) => {
    console.log(result.seeded ? 'Тестовые данные созданы' : 'Данные уже есть, посев пропущен');
    return prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
