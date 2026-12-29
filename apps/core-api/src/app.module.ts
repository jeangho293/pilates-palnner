import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { GlobalDomainModule } from './modules/global-domain.module';
import { DatabasesModule } from '@databases';
import { ConfigsModule } from '@configs';
import { ContextModule } from '@libs/context';
import { ContextMiddleware, UUIDMiddleware } from '@middlewares';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { ExceptionFilter } from '@libs/filters';
import { RequestLoggerInterceptor } from '@libs/interceptors';
import { JwtModule } from '@libs/jwt';
import { StorageModule } from '@libs/storage';

@Module({
  imports: [ConfigsModule, ContextModule, DatabasesModule, JwtModule, StorageModule, GlobalDomainModule],
  controllers: [],
  providers: [
    { provide: APP_FILTER, useClass: ExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: RequestLoggerInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(ContextMiddleware, UUIDMiddleware).forRoutes('*');
  }
}
