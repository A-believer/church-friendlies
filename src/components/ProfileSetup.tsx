"use client";

import { useState } from "react";
import {
  customDenomination,
  resolveDenomination,
  searchDenominations,
  type Denomination,
} from "@/lib/denominations";
import { detectCountry } from "@/lib/detect-country";
import type { Profile } from "@/lib/profile";

interface Props {
  initial?: Profile | null;
  onSave: (p: Profile) => void;
  onCancel?: () => void;
}

export default function ProfileSetup({ initial, onSave, onCancel }: Props) {
  const [text, setText] = useState(initial?.denomName ?? "");
  const [selected, setSelected] = useState<Denomination | null>(
    initial ? { key: initial.denomKey, name: initial.denomName, abbr: initial.denomAbbr, aliases: [] } : null
  );
  const [open, setOpen] = useState(false);
  const [country, setCountry] = useState(initial?.country ?? "");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  async function locate() {
    setLocating(true);
    setLocationError("");
    try { setCountry(await detectCountry()); }
    catch (error) { setLocationError(error instanceof Error ? error.message : "Location lookup failed."); }
    finally { setLocating(false); }
  }

  const suggestions = searchDenominations(text, 6);
  const typed = text.trim();
  const showCustom = typed.length >= 2 && !resolveDenomination(typed);

  const pick = (d: Denomination) => {
    setSelected(d);
    setText(d.name);
    setOpen(false);
  };

  const save = () => {
    const d = selected ?? resolveDenomination(typed) ?? (typed.length >= 2 ? customDenomination(typed) : null);
    if (!d) return;
    onSave({ denomKey: d.key, denomName: d.name, denomAbbr: d.abbr, country });
  };

  const canSave = (selected || typed.length >= 2) && country;

  return (
    <div className="animate-fade-in rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
      <h2 className="text-xl font-extrabold text-slate-800">Which church do you play for? ⛪</h2>
      <p className="mt-1 text-sm text-slate-500">
        No names needed. Your points go to your church on the leaderboard.
      </p>

      <label className="mt-5 block text-sm font-bold text-slate-700">Denomination / Church</label>
      <div className="relative mt-1.5">
        <input
          value={text}
          maxLength={60}
          onChange={(e) => {
            setText(e.target.value);
            setSelected(null);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="e.g. RCCG, Winners, Deeper Life, Catholic…"
          className="h-12 w-full rounded-2xl border-2 border-slate-200 px-4 text-base outline-none focus:border-indigo-500"
          autoComplete="off"
        />
        {selected && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">
            ✓ {selected.abbr}
          </span>
        )}
        {open && !selected && (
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

      <div className="mt-4">
        <h3 className="text-sm font-bold text-slate-700">Your country</h3>
        <p className="mt-1 text-xs text-slate-500">
          Allow location access to detect your country. BigDataCloud receives your device coordinates and IP for the lookup.
          Church Friendlies saves only the country.
        </p>
        {country && <p className="mt-2 font-bold text-slate-700">📍 {country}</p>}
        <button type="button" disabled={locating} onClick={() => void locate()}
          className="mt-2 rounded-xl bg-indigo-50 px-4 py-2 font-bold text-indigo-600 disabled:opacity-50">
          {locating ? "Detecting country…" : country ? "Update location" : "Allow location access"}
        </button>
        {locationError && <p role="alert" className="mt-2 text-sm text-rose-500">{locationError}</p>}
      </div>

      <div className="mt-6 flex gap-3">
        {onCancel && (
          <button onClick={onCancel} className="h-12 flex-1 rounded-2xl bg-slate-100 font-bold text-slate-600">
            Cancel
          </button>
        )}
        <button
          disabled={!canSave}
          onClick={save}
          className="h-12 flex-[2] rounded-2xl bg-indigo-600 font-extrabold text-white shadow-md shadow-indigo-200 disabled:opacity-40 active:scale-[0.98]"
        >
          Save & continue
        </button>
      </div>
    </div>
  );
}
