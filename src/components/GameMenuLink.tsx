"use client";

import Link from "next/link";

export default function GameMenuLink({ playing = false }: { playing?: boolean }) {
  return <Link href="/#game-modes" className="compact-button self-start"
    onClick={playing ? e => {
      if (!window.confirm("Leave this round and return to the game menu?")) e.preventDefault();
    } : undefined}>← Game mode menu</Link>;
}
