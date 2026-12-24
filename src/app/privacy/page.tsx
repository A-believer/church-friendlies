"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import FeatureBanner from "@/components/FeatureBanner";
import SectionArt from "@/components/SectionArt";

export default function PrivacyPage() {
  const [disabled, setDisabled] = useState(false);
  useEffect(() => {
    // Read the browser preference after mounting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDisabled(localStorage.getItem("churchfriendlies.noTracking") === "yes");
  }, []);
  function change(value: boolean) {
    localStorage.setItem("churchfriendlies.noTracking", value ? "yes" : "no");
    if (value) {
      localStorage.removeItem("churchfriendlies.visitor");
      localStorage.removeItem("churchfriendlies.visitDay");
      sessionStorage.removeItem("churchfriendlies.visitSession");
    }
    setDisabled(value);
    // Restart the page so the analytics SDK is not initialized after opting out.
    window.location.reload();
  }
  return <div className="grid gap-4">
    <TopBar title="Privacy" />
    <FeatureBanner kind="privacy"><p className="feature-eyebrow">Privacy settings</p>
      <h2 className="text-2xl font-black">Your data, your choices</h2></FeatureBanner>
    <section className="admin-panel grid gap-3">
      <div className="section-title"><SectionArt kind="admin" /><h2 className="text-xl font-black">Analytics</h2></div>
      <p>We use a random browser ID to count visitors and sessions. When a tracked browser completes a game, we mark its visitor record as having played. We also count browsers that open the support link. The server stores a hash of the browser ID, visit dates and the played flag. We do not store IP addresses in the visitor records.</p>
      <label className="flex items-center gap-2 font-bold">
        <input type="checkbox" checked={disabled} onChange={(e) => change(e.target.checked)} />
        Stop analytics from this browser
      </label>
      <p className="admin-note">When enabled, Google Analytics may collect page views and game completion events. This setting stops future tracking on this browser. Previously recorded counts remain.</p>
    </section>
    <section className="admin-panel grid gap-2">
      <div className="section-title"><SectionArt kind="privacy" /><h2 className="text-xl font-black">Church and location</h2></div>
      <p>Your selected church, country and player name are saved for games. Your individual XP is stored with your account. Google sign-in connects your account to Google. If you allow location access, a location service receives your coordinates to find your country. You can decline and still play.</p>
      <p>Private challenges show your player name and church to anyone with the link. The first eligible player to accept joins the match. Anonymous sign-in remembers this browser’s player ID.</p>
    </section>
    <section className="admin-panel grid gap-2">
      <h2 className="text-xl font-black">Push reminders</h2>
      <p>If you enable reminders, we store a Firebase messaging token, your player ID, time zone and reminder choices to deliver notifications. Turn reminders off in App &amp; reminders to remove the subscription.</p>
    </section>
  </div>;
}
