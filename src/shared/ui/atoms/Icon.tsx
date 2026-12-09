const paths = {
  dashboard: "M3 10l9-7 9 7v10H3z M9 20v-7h6v7",
  queue: "M9 6h12 M9 12h12 M9 18h12 M3 6h1 M3 12h1 M3 18h1",
  library: "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z",
  collections: "M3 7h7l2 2h9v11H3z M3 7V5h7l2 2h7",
  schedule: "M4 6h16v14H4z M8 3v6 M16 3v6 M4 10h16 M8 14h2 M14 14h2",
  history: "M12 7v6l4 2 M3 12a9 9 0 1 0 3-7 M3 4v5h5",
  platforms: "M3 5h18v12H3z M8 21h8 M12 17v4",
  settings: "M4 7h16 M4 12h16 M4 17h16 M8 4v6 M16 9v6 M10 14v6",
  more: "M5 12h.1 M12 12h.1 M19 12h.1",
  close: "M6 6l12 12 M18 6L6 18",
  menu: "M4 6h16 M4 12h16 M4 18h16",
  filter: "M4 5h16l-6 7v6l-4 2v-8z",
  search: "M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  up: "M6 14l6-6 6 6",
  down: "M6 10l6 6 6-6",
  left: "M14 6l-6 6 6 6",
  right: "M10 6l6 6-6 6",
  lock: "M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4",
  plus: "M12 5v14 M5 12h14",
  info: "M12 11v6 M12 7h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  check: "M5 12l4 4L19 6",
  target: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10 M12 12h.1",
  repeat: "M18 2l4 4-4 4 M2 10V8a2 2 0 0 1 2-2h18 M6 22l-4-4 4-4 M22 14v2a2 2 0 0 1-2 2H2",
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 3 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={paths[name]} />
    </svg>
  );
}
