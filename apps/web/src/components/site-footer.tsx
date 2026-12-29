import { CENTER } from "@/lib/center";

export function SiteFooter() {
  return (
    <footer className="border-t border-line pb-20 md:pb-0">
      <div className="container-page flex flex-col gap-1 py-6 text-xs text-muted md:flex-row md:gap-6">
        <span>{CENTER.name} · {CENTER.address}</span>
        <span>{CENTER.hours}</span>
        <span>문의 {CENTER.phone}</span>
      </div>
    </footer>
  );
}
