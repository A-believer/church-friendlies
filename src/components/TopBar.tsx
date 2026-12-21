import Link from "next/link";
import BrandMark from "./BrandMark";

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
      <h1 className="flex-1 text-lg font-extrabold text-slate-800">{title}</h1>
      <BrandMark size={34} />
    </header>
  );
}

export function Logo({ size = "lg" }: { size?: "lg" | "sm" }) {
  return (
    <div className={`flex items-center gap-2 ${size === "lg" ? "text-4xl" : "text-xl"} font-black tracking-tight`}>
      <BrandMark size={size === "lg" ? 56 : 30} />
      <span>Church Friendlies</span>
    </div>
  );
}
