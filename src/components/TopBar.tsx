import Link from "next/link";

export default function TopBar({ title, backHref = "/" }: { title: string; backHref?: string }) {
  return (
    <header className="mb-4 flex items-center gap-3">
      <Link
        href={backHref}
        aria-label="Back"
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl shadow-sm ring-1 ring-slate-200 active:scale-95"
      >
        ←
      </Link>
      <h1 className="text-lg font-extrabold text-slate-800">{title}</h1>
    </header>
  );
}

export function Logo({ size = "lg" }: { size?: "lg" | "sm" }) {
  return (
    <div className={`flex items-center gap-2 ${size === "lg" ? "text-4xl" : "text-xl"} font-black tracking-tight`}>
      <span className="text-indigo-600">Church <span className="rounded-lg bg-amber-400 px-1 text-indigo-950">Friendlies</span></span>
    </div>
  );
}
