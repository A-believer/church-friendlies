"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";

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
    }
    setDisabled(value);
  }
  return <div className="grid gap-4">
    <TopBar title="Privacy" />
    <section className="admin-panel grid gap-3">
      <h2 className="text-xl font-black">Visitor statistics</h2>
      <p>We use a random browser ID to count visits. The server stores a hash of that ID and the visit date. We do not store IP addresses in the visitor records.</p>
      <label className="flex items-center gap-2 font-bold">
        <input type="checkbox" checked={disabled} onChange={(e) => change(e.target.checked)} />
        Stop counting visits from this browser
      </label>
      <p className="admin-note">This setting applies to future visits. Previously recorded counts remain.</p>
    </section>
    <section className="admin-panel grid gap-2">
      <h2 className="text-xl font-black">Church and location</h2>
      <p>Your selected church and country are saved for games. If you allow location access, a location service receives your coordinates to find your country. You can decline and still play.</p>
    </section>
  </div>;
}
