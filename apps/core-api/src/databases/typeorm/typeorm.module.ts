import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import entities from './entities';
import { ConfigsService } from '@configs';
import { MIGRATIONS } from './data-source';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigsService],
      useFactory: (configsService: ConfigsService) => ({
        ...configsService.mysql,
        entities,
        // NOTE: synchronize는 컬럼 타입이 바뀌면 컬럼을 지웠다 다시 만들어 데이터를 잃는다.
        // 스키마 변경은 마이그레이션(src/databases/migrations)으로만 한다.
        synchronize: false,
        migrations: MIGRATIONS,
      }),
    }),
  ],
})
export class NestTypeormModule {}
