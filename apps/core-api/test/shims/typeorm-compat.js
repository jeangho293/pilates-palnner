/**
 * @nestjs/typeorm의 dist/common/typeorm-compat.js 대체 (테스트 전용).
 * 원본은 import.meta.url을 써서 jest(CommonJS)로 변환할 수 없어, 같은 동작을 CommonJS로 옮겼다.
 * TypeORM v1에는 Connection·AbstractRepository가 없어 둘 다 undefined가 된다.
 */
function resolveTypeormExport(exportName) {
  try {
    return require('typeorm')[exportName];
  } catch {
    return undefined;
  }
}

module.exports = {
  Connection: resolveTypeormExport('Connection'),
  AbstractRepository: resolveTypeormExport('AbstractRepository'),
};
