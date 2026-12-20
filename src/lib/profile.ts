"use client";

import { useEffect, useState, useCallback } from "react";
import { formatLocation } from "./locations";

export interface Profile {
  denomKey: string;
  denomName: string;
  denomAbbr: string;
  country: string;
  region: string;
}

const STORAGE_KEY = "faithclash.profile.v1";

export function profileLocation(p: Profile) {
  return formatLocation(p.country, p.region);
}

export function useProfile() {
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setProfileState(JSON.parse(raw));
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
