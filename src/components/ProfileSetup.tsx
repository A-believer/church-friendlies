"use client";

import { useRef, useState } from "react";
import {
  customDenomination,
  resolveDenomination,
  searchDenominations,
  type Denomination,
} from "@/lib/denominations";
import { detectCountry } from "@/lib/detect-country";
import type { Profile } from "@/lib/profile";
import { openAccount, openResume } from "./AccountCenter";
import { firebaseConfigured } from "@/lib/firebase";
import SectionArt from "./SectionArt";

interface Props {
  initial?: Profile | null;
  onSave: (p: Profile) => void;
  onCancel?: () => void;
}

export default function ProfileSetup({ initial, onSave, onCancel }: Props) {
  const [text, setText] = useState(initial?.denomName ?? "");
  const [displayName, setDisplayName] = useState(initial?.displayName ?? (typeof window !== "undefined" ? localStorage.getItem("churchfriendlies.accountName") ?? "" : ""));
  const [selected, setSelected] = useState<Denomination | null>(
    initial ? { key: initial.denomKey, name: initial.denomName, abbr: initial.denomAbbr, aliases: [] } : null
  );
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [custom, setCustom] = useState(false);
  const lookup = useRef<Promise<string> | null>(null);

  function startLookup() {
    if (!lookup.current) {
      lookup.current = detectCountry().catch(() => "Unknown");
    }
    return lookup.current;
  }

  const suggestions = searchDenominations(text, 6);
  const typed = text.trim();
  const showCustom = typed.length >= 2 && !resolveDenomination(typed);

  const pick = (d: Denomination) => {
    setSelected(d);
    setText(d.name);
    setOpen(false);
    setCustom(false);
    if (!initial?.country || initial.country === "Unknown") void startLookup();
  };

  const save = async () => {
    const d = custom && typed.length >= 2 ? customDenomination(typed)
      : selected ?? resolveDenomination(typed) ?? (typed.length >= 2 ? customDenomination(typed) : null);
    if (!d) return;
    setSaving(true);
    let country = initial?.country || "Unknown";
    if (country === "Unknown") {
      country = await startLookup();
    }
    onSave({ denomKey: d.key, denomName: d.name, denomAbbr: d.abbr, country,
      ...(displayName.trim() ? { displayName: displayName.trim() } : {}) });
    setSaving(false);
  };

  const canSave = Boolean(displayName.trim() && (selected || typed.length >= 2)) && !saving;

  return (
    <form onSubmit={e => { e.preventDefault(); if (canSave) void save(); }} className="profile-setup animate-fade-in rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <div className="section-title"><SectionArt kind="profile" />
        <h2 className="text-xl font-extrabold text-slate-800">Which church do you play for?</h2></div>
      {firebaseConfigured && <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="invite-action" onClick={openAccount}>Protect progress with Google</button>
        <button type="button" className="account-button" onClick={openResume}>Restore with profile ID</button>
      </div>}
      {firebaseConfigured && <p className="mt-2 text-sm text-slate-500">You can keep playing as a guest. Link Google to restore this same progress on another device. A profile ID and recovery key are available as an optional backup.</p>}
      <p className="mt-1 text-sm text-slate-500">
        Choose a listed denomination or enter your own church. If you allow location access, a location service will find your country. You can decline and still play.
      </p>
      <label htmlFor="display-name" className="mt-5 block text-sm font-bold text-slate-700">Player name</label>
      <input id="display-name" required value={displayName} maxLength={40} onChange={e => setDisplayName(e.target.value)}
        placeholder="Name friends will see" autoComplete="nickname"
        className="mt-1.5 h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4" />

      <label htmlFor="church-name" className="mt-5 block text-sm font-bold text-slate-700">{custom ? "Your church or denomination name" : "Church or denomination"}</label>
      <div className="relative mt-1.5" onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}>
        <input
          id="church-name"
          value={text}
          maxLength={60}
          onChange={(e) => {
            setText(e.target.value);
            setSelected(null);
            setOpen(!custom);
          }}
          onFocus={() => setOpen(!custom)}
          placeholder="e.g. RCCG, Winners, Deeper Life, Catholic…"
          className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-base outline-none focus:border-indigo-500"
          autoComplete="off"
        />
        {open && !selected && !custom && (
          <ul className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-2xl bg-white p-1 shadow-lg ring-1 ring-slate-200">
            {suggestions.map((d) => (
              <li key={d.key}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(d)}
                  className="flex w-full flex-col rounded-xl px-3 py-2 text-left hover:bg-indigo-50"
                >
                  <span className="font-bold text-slate-800">{d.abbr}</span>
                  {d.abbr !== d.name && <span className="text-xs text-slate-500">{d.name}</span>}
                </button>
              </li>
            ))}
            {showCustom && (
              <li>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(customDenomination(typed))}
                  className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
                >
                  + Use “{typed}”
                </button>
              </li>
            )}
          </ul>
        )}
      </div>
      {selected && <p className="mt-2 text-sm font-bold text-emerald-600">✓ Selected: {selected.name}</p>}
      <button type="button" className="mt-3 text-sm font-bold text-indigo-600 underline"
        onClick={() => {
          setCustom(!custom); setOpen(false); setSelected(null);
          if (custom) setText("");
        }}>
        {custom ? "Search the list instead" : "Add a church or denomination not listed"}
      </button>
      {custom && <p className="mt-1 text-sm text-slate-500">Enter the name above, then save to use it for your games.</p>}

      <button type="button" onClick={() => pick({ key: "unaffiliated", name: "No Church Affiliation", abbr: "Unaffiliated", aliases: [] })}
        className="mt-3 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-700">
        I’m not part of a church
      </button>

      <div className="mt-6 flex gap-3">
        {onCancel && (
          <button type="button" onClick={onCancel} className="h-12 flex-1 rounded-2xl bg-slate-100 font-bold text-slate-600">
            Cancel
          </button>
        )}
        <button
          disabled={!canSave}
          type="submit"
          className="h-12 flex-[2] rounded-2xl bg-indigo-600 font-extrabold text-white shadow-md shadow-indigo-200 disabled:opacity-40 active:scale-[0.98]"
        >
          {saving ? "Continuing…" : "Save & continue"}
        </button>
      </div>
    </form>
  );
}
