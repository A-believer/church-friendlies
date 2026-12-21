export type ControlIconName = "back" | "home" | "repeat" | "sliders" | "music" | "invite";

export default function ControlIcon({ name, size = 20 }: { name: ControlIconName; size?: number }) {
  const paths: Record<ControlIconName, string> = {
    back: "M19 12H5m7-7-7 7 7 7",
    home: "m3 10 9-7 9 7v10h-6v-6H9v6H3z",
    repeat: "M20 7v5h-5M4 17v-5h5M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2",
    sliders: "M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6M7 14v6",
    music: "M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3Zm11-2a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3Z",
    invite: "M15 19H3v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2ZM9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm9 5v8m-4-4h8",
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
