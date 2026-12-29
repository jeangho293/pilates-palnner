/** 업로드 이미지 공통 규칙 */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export type ImageExtension = 'jpg' | 'png' | 'webp';

/**
 * 파일 앞부분(매직 넘버)으로 실제 이미지 형식을 판별한다. 클라이언트가 보낸 MIME 타입은 믿지 않는다.
 * jpg·png·webp가 아니면 undefined.
 */
export function detectImageExtension(buffer: Buffer): ImageExtension | undefined {
  if (!buffer || buffer.length < 12) {
    return undefined;
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }

  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png';
  }

  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }

  return undefined;
}

/** multer가 넘겨주는 업로드 파일 중 이 앱이 쓰는 값 */
export interface UploadedImageFile {
  buffer: Buffer;
  size: number;
}
