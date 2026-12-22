import Link from "next/link";
import FeatureBanner from "@/components/FeatureBanner";
import TopBar from "@/components/TopBar";

export default function NotFound() {
  return <div className="grid gap-4">
    <TopBar title="Page not found" />
    <FeatureBanner kind="book">
      <p className="feature-eyebrow">Church Friendlies</p>
      <h2 className="text-2xl font-black">This page is unavailable</h2>
      <p className="mt-2">Head home to choose a game.</p>
    </FeatureBanner>
    <Link href="/" className="invite-action">Back to home</Link>
  </div>;
}
