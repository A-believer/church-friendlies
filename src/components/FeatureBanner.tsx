import type { ReactNode } from "react";
import SectionArt, { type ArtKind } from "./SectionArt";

export default function FeatureBanner({ kind, children }: { kind: ArtKind; children: ReactNode }) {
  return <section className={`feature-banner feature-${kind}`}>
    <div className="feature-banner-copy">{children}</div>
    <SectionArt kind={kind} />
  </section>;
}
