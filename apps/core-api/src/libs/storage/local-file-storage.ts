import { Injectable } from '@nestjs/common';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, normalize, sep } from 'node:path';
import { randomUUID } from 'node:crypto';
import { FileStorage } from './file-storage';

/** 로컬 저장 위치 (core-api 실행 경로 기준). main.ts가 이 폴더를 UPLOAD_URL_PREFIX로 정적 제공한다 */
export const UPLOAD_ROOT = join(process.cwd(), 'uploads');
export const UPLOAD_URL_PREFIX = '/uploads';

@Injectable()
export class LocalFileStorage extends FileStorage {
  async save({ directory, extension, buffer }: { directory: string; extension: string; buffer: Buffer }) {
    const fileName = `${randomUUID()}.${extension}`;

    await mkdir(join(UPLOAD_ROOT, directory), { recursive: true });
    await writeFile(join(UPLOAD_ROOT, directory, fileName), buffer);

    return `${UPLOAD_URL_PREFIX}/${directory}/${fileName}`;
  }

  async remove(url: string) {
    if (!url?.startsWith(`${UPLOAD_URL_PREFIX}/`)) {
      return;
    }

    const filePath = normalize(join(UPLOAD_ROOT, url.slice(UPLOAD_URL_PREFIX.length)));

    // NOTE: ../ 등으로 저장 폴더 밖을 가리키면 지우지 않는다.
    if (!filePath.startsWith(UPLOAD_ROOT + sep)) {
      return;
    }

    await rm(filePath, { force: true });
  }
}
