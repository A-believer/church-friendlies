import { useId } from "react";

export default function BibleLoader({ welcome = false }: { welcome?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <div className="bible-loader" role="status" aria-live="polite">
      <div className="bible-loader-content">
        <svg className="bible-loader-art" viewBox="0 0 240 190" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-cover`} x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#8059ad" /><stop offset="1" stopColor="#392351" />
            </linearGradient>
            <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="0.8" y2="1">
              <stop stopColor="#fff4d5" /><stop offset="1" stopColor="#e6b779" />
            </linearGradient>
            <radialGradient id={`${id}-glow`}>
              <stop stopColor="#ffd68e" stopOpacity=".52" /><stop offset="1" stopColor="#ffd68e" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle className="bible-loader-glow" cx="120" cy="86" r="80" fill={`url(#${id}-glow)`} />
          <g className="bible-loader-sparks" fill="#ffd68e">
            <path d="M120 9 Q123 21 133 25 Q123 28 120 40 Q117 28 107 25 Q117 21 120 9Z" />
            <path d="M54 42 Q56 49 62 51 Q56 53 54 60 Q52 53 46 51 Q52 49 54 42Z" />
            <path d="M184 34 Q186 41 192 43 Q186 45 184 52 Q182 45 176 43 Q182 41 184 34Z" />
            <circle cx="75" cy="28" r="2" /><circle cx="202" cy="67" r="2" /><circle cx="38" cy="76" r="2" />
          </g>
          <g className="bible-loader-book">
            <path d="M28 82 Q72 68 120 94 Q168 68 212 82 L216 142 Q171 132 120 157 Q69 132 24 142Z" fill={`url(#${id}-cover)`} stroke="#e8b77a" strokeWidth="3" strokeLinejoin="round" />
            <g className="bible-loader-left">
              <path d="M120 94 Q78 69 33 79 L36 133 Q78 126 120 150Z" fill={`url(#${id}-paper)`} stroke="#b98057" strokeWidth="2" />
              <path d="M46 91 Q77 88 105 103 M47 100 Q77 97 105 112 M48 109 Q77 106 105 121" fill="none" stroke="#b17c56" strokeWidth="2" strokeLinecap="round" />
            </g>
            <g className="bible-loader-right">
              <path d="M120 94 Q162 69 207 79 L204 133 Q162 126 120 150Z" fill={`url(#${id}-paper)`} stroke="#b98057" strokeWidth="2" />
              <path d="M166 85 V103 M159 92 H173" fill="none" stroke="#926047" strokeWidth="3" strokeLinecap="round" />
              <path d="M136 116 Q163 103 193 105 M136 125 Q163 112 192 114" fill="none" stroke="#b17c56" strokeWidth="2" strokeLinecap="round" />
            </g>
            <path className="bible-loader-flip" d="M120 94 Q162 69 207 79 L204 133 Q162 126 120 150Z" fill="#fff0cb" stroke="#c79566" strokeWidth="1.5" />
            <path d="M120 95 V151" stroke="#a66e50" strokeWidth="2" />
            <path d="M123 149 Q130 145 137 143 V165 L130 160 L123 168Z" fill="#a85d86" stroke="#703858" strokeWidth="1.5" />
          </g>
        </svg>
        <p className="bible-loader-brand">Church Friendlies</p>
        <p className="bible-loader-caption">{welcome ? "Welcome to the Word" : "Opening your page"}</p>
        <span className="bible-loader-dots" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  );
}
