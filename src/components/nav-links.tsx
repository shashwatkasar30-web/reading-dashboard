// No "use client" here: both the navigation and the More page read this list.

export const LINKS = [
  { href: "/", label: "Today", icon: "M4 11 12 4l8 7v9H4z" },
  { href: "/write", label: "Write", icon: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4" },
  { href: "/ideas", label: "Brainstorm", icon: "M12 3a6 6 0 0 0-3.500 10.900V17h7v-3.100A6 6 0 0 0 12 3zM9 21h6" },
  { href: "/notes", label: "Notes", icon: "M5 4h14v16H5zM9 9h6M9 13h6" },
  { href: "/cases", label: "Cases", icon: "M4 8h16v12H4zM9 8V4h6v4", more: true },
  { href: "/youtube", label: "YouTube", icon: "M4 6h16v12H4zM10 9l5 3-5 3z", more: true },
  { href: "/guide", label: "How to write", icon: "M12 6c-2-2-5-2-8-1v14c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zM12 6v14", more: true },
  { href: "/sources", label: "Sources", icon: "M5 19a2 2 0 1 0 0-.010M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16", more: true },
  { href: "/settings", label: "Settings", icon: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6", more: true },
];

export function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
