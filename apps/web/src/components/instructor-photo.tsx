/** 강사 사진 (없으면 이름 첫 글자). 사진은 /uploads 프록시로 core-api에서 온다 */
export function InstructorPhoto({ name, url, className = "" }: { name: string; url: string | null; className?: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element -- 업로드 사진은 core-api가 주는 경로라 next/image 최적화 대상이 아니다
    return <img src={url} alt={`${name} 강사`} className={`object-cover ${className}`} loading="lazy" />;
  }
  return (
    <div aria-hidden className={`grid place-items-center bg-brand-soft font-serif text-3xl text-brand-strong ${className}`}>
      {name.slice(0, 1)}
    </div>
  );
}
