/**
 * 파일 저장소. 지금은 로컬 디스크(LocalFileStorage)를 쓰고, S3 등으로 바꿀 때는 이 클래스를 구현해
 * StorageModule의 provider만 교체한다.
 */
export abstract class FileStorage {
  /**
   * 파일을 저장하고 공개 주소(예: `/uploads/instructors/xxx.webp`)를 돌려준다.
   */
  abstract save(args: { directory: string; extension: string; buffer: Buffer }): Promise<string>;

  /**
   * save가 돌려준 주소의 파일을 지운다. 이 저장소가 만든 주소가 아니면 무시한다.
   */
  abstract remove(url: string): Promise<void>;
}
