import Link from "next/link";
import { Icon, LINKS } from "@/components/nav-links";

export default function MorePage() {
  return (
    <div>
      <h1 className="title">More</h1>
      <ul className="mt-5 grid grid-cols-2 gap-3">
        {LINKS.filter((l) => l.more).map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="card flex h-full flex-col gap-3 font-medium">
              <Icon d={l.icon} />
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
