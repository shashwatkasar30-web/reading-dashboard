"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, LINKS } from "./nav-links";

export function Nav() {
  const path = usePathname();
  if (path === "/login") return null;
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/read") : path.startsWith(href));
  const primary = LINKS.filter((l) => !l.more);
  const inMore = path === "/more" || LINKS.some((l) => l.more && active(l.href));

  return (
    <>
      {/* Laptop: side bar */}
      <nav aria-label="Main" className="fixed inset-y-0 left-0 hidden w-56 flex-col gap-1 border-r border-line bg-surface p-4 lg:flex">
        <div className="mb-4 px-3 font-serif text-lg font-semibold">Reading & Writing</div>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}
            className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium ${active(l.href) ? "bg-butter" : "text-muted hover:bg-bg"}`}>
            <Icon d={l.icon} />
            {l.label}
          </Link>
        ))}
      </nav>
      {/* Phone: bottom bar */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {[...primary, { href: "/more", label: "More", icon: "M5 12h.010M12 12h.010M19 12h.010" }].map((l) => {
          const on = l.href === "/more" ? inMore : active(l.href);
          return (
            <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined}
              className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 text-[0.68rem] font-medium ${on ? "text-ink" : "text-muted"}`}>
              <span className={`rounded-full px-3 py-0.5 ${on ? "bg-butter" : ""}`}>
                <Icon d={l.icon} />
              </span>
              {l.label}
            </Link>
          );
        })}
      </nav>
      {/* Makes room for the side bar */}
      <style>{`@media (min-width: 64rem) { body { padding-left: 14rem; } }`}</style>
    </>
  );
}
