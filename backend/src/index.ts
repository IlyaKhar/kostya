import { env } from './config/env';
import { createApp } from './app';
import { prisma } from './lib/prisma';
import { ensureSeed } from './services/seed.service';

async function connectWithRetry() {
  for (let attempt = 1; attempt <= 15; attempt += 1) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return;
    } catch (error) {
      console.error(`База недоступна, попытка ${attempt}/15`);
      if (attempt === 15) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

async function main() {
  await connectWithRetry();
  if (env.seedOnStart) {
    const result = await ensureSeed();
    console.log(result.seeded ? 'Тестовые данные загружены' : 'Тестовые данные уже существуют');
  }
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`API слушает порт ${env.port}`);
  });
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
