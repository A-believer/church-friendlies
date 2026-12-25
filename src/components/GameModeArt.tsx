type Mode = "daily" | "book" | "rivals" | "party";

function Sparkle({ x, y, color, size = 8 }: { x: number; y: number; color: string; size?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${size / 8})`}
    d="M0-8 2-2 8 0 2 2 0 8-2 2-8 0-2-2Z" fill={color} />;
}

export default function GameModeArt({ mode }: { mode: Mode }) {
  return <svg className="game-mode-art" viewBox="0 0 160 112" aria-hidden="true" focusable="false">
    {mode === "party" ? <>
      <ellipse cx="81" cy="64" rx="54" ry="39" fill="#f1a53c" opacity=".2" />
      <circle cx="80" cy="58" r="31" fill="#fff0bb" stroke="#9a5260" strokeWidth="3" />
      <path d="m63 55 7-17 10 10 10-10 8 17v16H63Z" fill="#f2b83f" stroke="#9a5260" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="70" cy="57" r="2.5" fill="#70435f" /><circle cx="90" cy="57" r="2.5" fill="#70435f" />
      <path d="M72 65q8 8 16 0" fill="none" stroke="#70435f" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="38" cy="55" r="15" fill="#9a75ce" stroke="#49386e" strokeWidth="2.5" /><circle cx="122" cy="55" r="15" fill="#f18c6d" stroke="#854558" strokeWidth="2.5" />
      <path d="M22 95q2-22 18-22t18 22M106 95q2-22 18-22t18 22" fill="#a28be0" stroke="#49386e" strokeWidth="2.5" /><path d="M106 95q2-22 18-22t18 22" fill="#f2a18b" stroke="#854558" strokeWidth="2.5" />
      <Sparkle x={26} y={23} color="#f3b83f" size={9} /><Sparkle x={135} y={22} color="#ac78da" size={8} /><Sparkle x={137} y={91} color="#f17d70" size={7} />
    </> : mode === "daily" ? <>
      <circle cx="82" cy="57" r="43" fill="#ffbd58" opacity=".24" />
      <path d="M108 34a18 18 0 1 0-30 13" fill="#ffd36c" stroke="#e88232" strokeWidth="2" />
      <g stroke="#e88232" strokeWidth="3" strokeLinecap="round"><path d="M95 10V4m17 13 5-5m2 22h7m-50-17-5-5" /></g>
      <g transform="rotate(-9 75 64)" stroke="#763c41" strokeWidth="2.5" strokeLinejoin="round">
        <rect x="39" y="33" width="70" height="65" rx="10" fill="#a94d42" />
        <rect x="36" y="28" width="70" height="65" rx="10" fill="#fff1c5" />
        <path d="M36 39q0-11 10-11h50q10 0 10 11v10H36Z" fill="#ff795f" />
        <path d="M51 22v13m40-13v13" stroke="#713449" strokeWidth="5" strokeLinecap="round" />
        <path d="m61 69 8 8 16-19" fill="none" stroke="#188779" strokeWidth="5" strokeLinecap="round" />
      </g>
      <Sparkle x={22} y={42} color="#ff8a67" size={7} /><Sparkle x={126} y={72} color="#e77836" size={8} />
      <circle cx="24" cy="79" r="3" fill="#e77836" /><circle cx="119" cy="94" r="2.5" fill="#ffbd58" />
    </> : mode === "book" ? <>
      <circle cx="79" cy="58" r="44" fill="#3abbb1" opacity=".23" />
      <g stroke="#28566b" strokeWidth="2.5" strokeLinejoin="round">
        <path d="M25 45q26-9 54 7 27-16 55-7l-4 44q-25-7-51 10-27-17-51-10Z" fill="#297e92" />
        <path d="M29 38q25-8 50 9 26-17 51-9l-3 42q-24-7-48 10-25-17-48-10Z" fill="#fcebc4" />
        <path d="M79 47v43M39 49q17-3 31 7m-30 2q16-2 30 7m18-9q16-10 32-7m-32 16q16-10 30-8" fill="none" stroke="#b89069" strokeWidth="2" />
        <path d="M99 40v23l6-6 6 2V36" fill="#f27763" stroke="#a6474a" />
      </g>
      <Sparkle x={78} y={22} color="#f7b94d" size={10} /><Sparkle x={20} y={32} color="#25a69c" size={6} />
      <Sparkle x={139} y={65} color="#25a69c" size={7} /><circle cx="119" cy="21" r="3" fill="#f7b94d" />
    </> : <>
      <ellipse cx="80" cy="61" rx="51" ry="39" fill="#a984ee" opacity=".22" />
      <g transform="rotate(-13 59 58)" stroke="#49386e" strokeWidth="2.5" strokeLinejoin="round">
        <rect x="31" y="29" width="53" height="65" rx="9" fill="#66499b" />
        <rect x="28" y="25" width="53" height="65" rx="9" fill="#b59af5" />
        <path d="m54 37 3 8 9 2-7 6 2 9-7-5-8 5 2-9-7-6 9-2Z" fill="#ffe18b" />
        <path d="M40 74h27" stroke="#7252af" strokeLinecap="round" />
      </g>
      <g transform="rotate(13 103 59)" stroke="#854558" strokeWidth="2.5" strokeLinejoin="round">
        <rect x="79" y="30" width="52" height="64" rx="9" fill="#ad596b" />
        <rect x="76" y="26" width="52" height="64" rx="9" fill="#ffae98" />
        <path d="m102 38 3 8 9 2-7 6 2 9-7-5-8 5 2-9-7-6 9-2Z" fill="#fff0ae" />
        <path d="M88 74h27" stroke="#b75e68" strokeLinecap="round" />
      </g>
      <Sparkle x={19} y={52} color="#9865e8" size={7} /><Sparkle x={139} y={29} color="#f17d70" size={8} />
      <Sparkle x={71} y={13} color="#e6a339" size={6} />
    </>}
  </svg>;
}
