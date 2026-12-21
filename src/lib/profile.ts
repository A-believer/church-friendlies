"use client";

import { useEffect, useState, useCallback } from "react";

export interface Profile {
  displayName?: string;
  denomKey: string;
  denomName: string;
  denomAbbr: string;
  country: string;
}

const STORAGE_KEY = "churchfriendlies.profile.v3";

export function profileLocation(p: Profile) {
  return p.country;
}

export function useProfile() {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("faithfriendlies.profile.v2") ?? localStorage.getItem("faithclash.profile.v1");
      if (raw) {
        const old = JSON.parse(raw);
        if (old.denomKey && old.denomName && old.denomAbbr && old.country) {
          const clean: Profile = { denomKey: old.denomKey, denomName: old.denomName, denomAbbr: old.denomAbbr, country: old.country,
            ...(typeof old.displayName === "string" && old.displayName.trim() ? { displayName: old.displayName.trim().slice(0, 40) } : {}) };
          localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
          localStorage.removeItem("faithclash.profile.v1");
          localStorage.removeItem("faithfriendlies.profile.v2");
          // Hydrate the saved browser profile after mounting.
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setProfileState(clean);
        }
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    const update = (event: Event) => setProfileState((event as CustomEvent<Profile | null>).detail);
    window.addEventListener("player-profile-updated", update);
    return () => window.removeEventListener("player-profile-updated", update);
  }, []);

  const setProfile = useCallback((p: Profile | null) => {
    if (p) localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    else localStorage.removeItem(STORAGE_KEY);
    setProfileState(p);
    window.dispatchEvent(new CustomEvent("player-profile-updated", { detail: p }));
  }, []);

  return { profile, setProfile, loaded };
}
