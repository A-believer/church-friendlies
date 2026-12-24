import argparse
import csv
import os
import sys
import types
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "campaign" / "localization" / "source"
DRAFT = ROOT / "campaign" / "localization" / "draft"
LOCAL_TRANSLATOR = ROOT / ".translation-venv"
os.environ.setdefault("XDG_DATA_HOME", str(LOCAL_TRANSLATOR / "argos-data"))
os.environ.setdefault("XDG_CONFIG_HOME", str(LOCAL_TRANSLATOR / "argos-config"))
os.environ.setdefault("XDG_CACHE_HOME", str(LOCAL_TRANSLATOR / "argos-cache"))
os.environ.setdefault("ARGOS_CHUNK_TYPE", "ARGOSTRANSLATE")

# The current Argos package bundles an optional MiniSBD import. This workflow
# uses Argos' own sequence-to-sequence splitter, so the optional ONNX path is
# intentionally unavailable in the local-only environment.
if "minisbd" not in sys.modules:
    module = types.ModuleType("minisbd")
    module.SBDetect = lambda *args, **kwargs: (_ for _ in ()).throw(
        RuntimeError("MiniSBD is not used by this translation workflow")
    )
    module.models = types.SimpleNamespace(cache_dir="", list_models=lambda: [])
    sys.modules["minisbd"] = module

from argostranslate import translate


class LocalNoSplit:
    def __init__(self, package):
        self.package = package

    def split_sentences(self, text):
        # Newline is the record boundary used by batch_translate. Argos passes
        # these lines to CTranslate2's translate_batch in one model call.
        return text.splitlines() or [""]


translate.StanzaSentencizer = LocalNoSplit
translate.MiniSBDSentencizer = LocalNoSplit
translate.SpacySentencizerSmall = LocalNoSplit


def main():
    parser = argparse.ArgumentParser(description="Create local Spanish/French review drafts.")
    parser.add_argument("--languages", nargs="+", choices=["es", "fr"], default=["es", "fr"])
    args = parser.parse_args()
    languages = translate.get_installed_languages()
    source_language = next(language for language in languages if language.code == "en")
    translators = {}
    for code in args.languages:
        target = next(language for language in languages if language.code == code)
        translators[code] = source_language.get_translation(target)
        if translators[code] is None:
            raise SystemExit(f"No local English-to-{code} model is installed.")

    files = sorted(SOURCE.glob("*.en.csv"))
    for language, translator in translators.items():
        out_dir = DRAFT / language
        out_dir.mkdir(parents=True, exist_ok=True)
        cache = {}
        for source_file in files:
            output_file = out_dir / source_file.name.replace(".en.csv", f".{language}.csv")
            old_rows = {}
            if output_file.exists():
                with output_file.open("r", encoding="utf-8-sig", newline="") as prior_file:
                    old_rows = {row["id"]: row for row in csv.DictReader(prior_file)}
            old_by_source = {row.get("source"): row.get("translation", "") for row in old_rows.values()
                             if row.get("source") and row.get("translation", "").strip()
                             and placeholder_shape(row["source"]) == placeholder_shape(row["translation"])
                             and not (row["source"] == row["translation"] and likely_display_text(row["source"]))}
            source_rows = []
            with source_file.open("r", encoding="utf-8-sig", newline="") as input_file:
                for row in csv.DictReader(input_file):
                    if row["source"] in old_by_source:
                        cache[row["source"]] = old_by_source[row["source"]]
                    previous = old_rows.get(row["id"])
                    if previous and previous.get("source") == row["source"] and previous.get("translation", "").strip() \
                            and placeholder_shape(previous["source"]) == placeholder_shape(previous["translation"]) \
                            and not (previous["source"] == previous["translation"] and likely_display_text(previous["source"])):
                        cache[row["source"]] = previous["translation"]
                    source_rows.append(row)
            pending = list(dict.fromkeys(row["source"] for row in source_rows if row["source"] not in cache))
            for start in range(0, len(pending), 128):
                chunk = pending[start:start + 128]
                cache.update(batch_translate(translator, chunk))
                print(f"{language}: {source_file.name} {min(start + len(chunk), len(pending))}/{len(pending)} unique", flush=True)
            rows = [{"id": row["id"], "source": row["source"], "translation": cache[row["source"]]} for row in source_rows]
            with output_file.open("w", encoding="utf-8", newline="") as output_file_handle:
                writer = csv.DictWriter(output_file_handle, fieldnames=["id", "source", "translation"])
                writer.writeheader()
                writer.writerows(rows)
            print(f"{language}: {source_file.name} -> {output_file.name} ({len(rows)} rows)")
        print(f"{language}: translated {len(cache)} unique source strings locally")


def protected_translate(translator, text):
    if not text.strip():
        return text
    return translator.translate(text)


def batch_translate(translator, texts):
    """Translate many independent lines with one CTranslate2 batch call."""
    if not texts:
        return {}
    import re
    lines = []
    for index, text in enumerate(texts):
        value = text.replace("\r\n", "\n").replace("\n", f"ZXQNL{index}QXZ")
        lines.append(value)
    try:
        translated = translator.translate("\n".join(lines)).splitlines()
        if len(translated) != len(lines):
            raise ValueError("Batch translation returned a different number of lines")
    except Exception:
        return {text: protected_translate(translator, text) for text in texts}
    results = {}
    for text, value in zip(texts, translated):
        value = re.sub(r"ZXQNL\d+QXZ", "\n", value)
        if value.strip() == text.strip() and likely_display_text(text):
            value = protected_translate(translator, text)
        results[text] = value
    return results


def placeholder_shape(value):
    import re
    return sorted(re.findall(r"\{\d+\}", value))


def likely_display_text(value):
    import re
    text = value.strip()
    if "Church Friendlies" in text or re.search(r"\d|[{}#/\\]", text):
        return False
    if not re.fullmatch(r"[A-Za-z][A-Za-z '&.,!?·:;()→-]*", text):
        return False
    return any(char.islower() for char in text)


if __name__ == "__main__":
    main()
