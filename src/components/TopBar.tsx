import Link from "next/link";
import BrandMark from "./BrandMark";
import ControlIcon from "./ControlIcon";
import { DonateButton } from "./AppSupport";

export default function TopBar({ title, backHref = "/", onBack }: { title: string; backHref?: string; onBack?: () => void }) {
  return (
    <header className="app-topbar mb-4 flex items-center gap-3">
      <Link
        href={backHref}
        onClick={onBack ? e => { e.preventDefault(); onBack(); } : undefined}
        aria-label="Back"
        title="Back"
        className="compact-button icon-button"
      >
        <ControlIcon name="back" />
      </Link>
      <h1 className="flex-1 text-lg font-extrabold text-slate-800">{title}</h1>
      <DonateButton />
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
