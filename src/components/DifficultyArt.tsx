import type { Difficulty } from "@/lib/questions";

export default function DifficultyArt({ level }: { level: Difficulty }) {
  return <svg className="difficulty-art" viewBox="0 0 80 64" aria-hidden="true" focusable="false">
    <circle cx="40" cy="32" r="27" fill="#e7b65d" opacity=".22" />
    <g stroke="#59436e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {level === "easy" ? <>
        <path d="M22 45q18-6 36 0l-4 9H26Z" fill="#e5aa78" />
        <path d="M40 44V25" fill="none" stroke="#467b69" strokeWidth="3" />
        <path d="M40 34Q22 34 23 21q16 0 17 13Z" fill="#70c8a3" />
        <path d="M40 27Q40 13 56 13q0 14-16 14Z" fill="#a4dfb3" />
      </> : level === "medium" ? <>
        <path d="M12 25q14-5 28 5 14-10 28-5l-2 23q-13-5-26 4-14-9-26-4Z" fill="#64b9b3" />
        <path d="M15 21q13-4 25 6 13-10 25-6l-2 22q-12-3-23 6-12-9-24-6Z" fill="#fff0c7" />
        <path d="M40 27v22m-20-19q9-1 15 4m10 0q8-5 15-4" fill="none" stroke="#aa805e" />
      </> : level === "apologist" ? <>
        <path d="M27 49h26l-4-8H31Z" fill="#c48ac8" />
        <path d="M34 41V29h12v12" fill="#ffd178" />
        <path d="M40 28q-14-7 1-20 0 7 6 11 4 7-7 9Z" fill="#ffad5e" />
        <path d="M23 32h-5m39 0h5M25 18l-4-4m34 4 4-4" stroke="#d8953c" />
      </> : level === "hard" ? <>
        <path d="M22 18h35q7 0 7 7v4H29v19q0 6-7 6-7 0-7-6V25q0-7 7-7Z" fill="#f4c67f" />
        <path d="M22 18q7 0 7 7v23q0 6 7 6h18q7 0 7-7V29H29" fill="#ffe8b2" />
        <path d="M35 33h19m-19 6h15m-15 6h11" stroke="#a57a58" />
      </> : <>
        <path d="m16 24 12 10 12-18 12 18 12-10-6 23H22Z" fill="#ffc75e" />
        <path d="M22 47h36v7H22Z" fill="#e7a15e" />
        <circle cx="40" cy="37" r="4" fill="#a887e7" />
        <circle cx="16" cy="23" r="3" fill="#ffe6a0" /><circle cx="40" cy="15" r="3" fill="#ffe6a0" />
        <circle cx="64" cy="23" r="3" fill="#ffe6a0" />
      </>}
    </g>
    <path d="m12 12 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Zm55 31 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#df9b4d" />
  </svg>;
}
