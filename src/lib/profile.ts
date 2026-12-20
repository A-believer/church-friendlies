"use client";

import { useEffect, useState, useCallback } from "react";

export interface Profile {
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
          const clean = { denomKey: old.denomKey, denomName: old.denomName, denomAbbr: old.denomAbbr, country: old.country };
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

  const setProfile = useCallback((p: Profile | null) => {
    if (p) localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    else localStorage.removeItem(STORAGE_KEY);
    setProfileState(p);
  }, []);

  return { profile, setProfile, loaded };
}
