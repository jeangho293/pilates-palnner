import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { UPLOAD_ROOT, UPLOAD_URL_PREFIX } from '@libs/storage';
import { AppModule } from './app.module';
import { requesterValidatorPipe } from '@libs/pipes';
import { logger } from '@libs/logger';

(async () => {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger });

  app.useGlobalPipes(requesterValidatorPipe);
  app.enableShutdownHooks();
  // NOTE: 로컬 저장소(LocalFileStorage)에 올린 파일을 공개 주소로 제공한다.
  app.useStaticAssets(UPLOAD_ROOT, { prefix: `${UPLOAD_URL_PREFIX}/`, index: false });
  await app.listen(process.env.PORT ?? 3000);
})();
