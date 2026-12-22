import GameModeArt from "./GameModeArt";

export type ArtKind = "daily" | "book" | "rivals" | "standing" | "privacy" | "admin" | "quiz" | "profile";

export default function SectionArt({ kind, className = "" }: { kind: ArtKind; className?: string }) {
  if (kind === "daily" || kind === "book" || kind === "rivals") {
    return <span className={`section-art ${className}`} aria-hidden="true"><GameModeArt mode={kind} /></span>;
  }
  return <svg className={`section-art ${className}`} viewBox="0 0 160 112" aria-hidden="true" focusable="false">
    {kind === "standing" ? <>
      <circle cx="80" cy="56" r="43" fill="#f7bd55" opacity=".23" />
      <g stroke="#60427e" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M26 72h34v27H26Z" fill="#a68ce6" /><path d="M60 55h39v44H60Z" fill="#ffd16b" />
        <path d="M99 78h34v21H99Z" fill="#f49888" /><path d="M24 99h112" strokeLinecap="round" />
        <path d="M67 28h27v11q0 13-14 16-13-3-13-16Z" fill="#ffbf50" />
        <path d="M67 31H57v6q0 10 12 10m25-16h10v6q0 10-12 10M80 55v7m-10 0h20" fill="none" />
      </g>
      <path d="m80 7 2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM33 36l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#e99b42" />
    </> : kind === "privacy" ? <>
      <circle cx="80" cy="56" r="43" fill="#51cbb5" opacity=".24" />
      <path d="M83 17 116 30v25q0 29-33 44-33-15-33-44V30Z" fill="#268f88" stroke="#24636d" strokeWidth="3" />
      <path d="M78 13 110 26v25q0 27-32 42-32-15-32-42V26Z" fill="#70d7bf" stroke="#24636d" strokeWidth="3" />
      <path d="M78 24 99 33v17q0 19-21 30-21-11-21-30V33Z" fill="#bff5df" />
      <path d="M68 49v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#355c72" strokeWidth="4" />
      <rect x="64" y="46" width="28" height="22" rx="5" fill="#ffd073" stroke="#705078" strokeWidth="2.5" />
      <circle cx="78" cy="56" r="3" fill="#705078" />
      <path d="m28 34 2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm105 29 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#31ad9d" />
    </> : kind === "profile" ? <>
      <circle cx="80" cy="56" r="43" fill="#51cbb5" opacity=".23" />
      <g stroke="#405776" strokeWidth="3" strokeLinejoin="round">
        <rect x="36" y="20" width="88" height="74" rx="13" fill="#51b9a7" />
        <rect x="32" y="15" width="88" height="74" rx="13" fill="#c1f1df" />
        <circle cx="62" cy="39" r="11" fill="#ffbf87" />
        <path d="M43 70q1-19 19-19t19 19Z" fill="#a88ce6" />
        <path d="M90 36h18M90 46h18M90 56h12" strokeLinecap="round" />
      </g>
      <path d="m132 24 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#e9a14e" />
    </> : kind === "admin" ? <>
      <circle cx="81" cy="56" r="43" fill="#9f83ee" opacity=".25" />
      <rect x="28" y="25" width="104" height="69" rx="11" fill="#7154ad" stroke="#49376f" strokeWidth="3" />
      <rect x="24" y="20" width="104" height="69" rx="11" fill="#e1d4ff" stroke="#49376f" strokeWidth="3" />
      <path d="M25 38h102" stroke="#8e72c9" strokeWidth="2.5" />
      <g fill="#8763cd"><circle cx="35" cy="29" r="3" /><circle cx="45" cy="29" r="3" /></g>
      <g stroke="#59457f" strokeWidth="2" strokeLinejoin="round">
        <rect x="37" y="65" width="14" height="15" rx="3" fill="#ffac91" />
        <rect x="57" y="54" width="14" height="26" rx="3" fill="#64cbbb" />
        <rect x="77" y="45" width="14" height="35" rx="3" fill="#a886ed" />
        <circle cx="108" cy="57" r="10" fill="#ffd16b" />
      </g>
      <path d="m139 17 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#e8a54d" />
    </> : <>
      <circle cx="80" cy="56" r="43" fill="#9f83ee" opacity=".22" />
      <g transform="rotate(-7 78 56)" stroke="#59457f" strokeWidth="2.5">
        <rect x="42" y="18" width="72" height="80" rx="12" fill="#8566c4" />
        <rect x="38" y="14" width="72" height="80" rx="12" fill="#e1d4ff" />
        <path d="M62 38q0-13 13-13t13 12q0 8-10 13-5 3-5 10" fill="none" stroke="#6844b6" strokeWidth="6" strokeLinecap="round" />
        <circle cx="73" cy="72" r="4" fill="#6844b6" />
      </g>
      <path d="m126 32 2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#f6b751" />
    </>}
  </svg>;
}
