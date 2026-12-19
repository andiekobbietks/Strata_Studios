#!/usr/bin/env python3
"""Normalize WIPO NCL 13-2026 taxonomy + indication master XML and reconcile them.

The WIPO taxonomy is language-independent and maps each six-digit basic number to
one class. Each language-specific indications file supplies the official label(s)
for that basic number. The normalized output is published only after all checks pass.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

EDITION = 13
VERSION = 2026
EFFECTIVE = "2026-01-01"

def local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1].split(":")[-1]

def children_named(node, name):
    return [child for child in list(node) if local(child.tag) == name]

def text_of(node):
    return " ".join(" ".join(node.itertext()).split())

def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def parse_taxonomy(path: Path):
    root = ET.parse(path).getroot()
    if local(root.tag) != "Taxonomy":
        raise ValueError(f"{path}: expected Taxonomy root, got {local(root.tag)}")
    edition = root.attrib.get("edition")
    version = root.attrib.get("version")
    # The taxonomy specification also carries Edition/Version in VersionInformation.
    info = next((x for x in root.iter() if local(x.tag) == "VersionInformation"), None)
    if info is not None:
        edition_node = next((x for x in info if local(x.tag) == "Edition"), None)
        version_node = next((x for x in info if local(x.tag) == "Version"), None)
        edition = text_of(edition_node) if edition_node is not None else edition
        version = text_of(version_node) if version_node is not None else version
    if str(edition) != str(EDITION) or str(version) != str(VERSION):
        raise ValueError(f"{path}: expected NCL {EDITION}-{VERSION}, got edition={edition}, version={version}")
    mapping = {}
    classes_seen = {"goods": set(), "services": set()}
    class_counts = Counter()
    for container_name, kind in (("ClassesOfGoods", "goods"), ("ClassesOfServices", "services")):
        container = next((x for x in root.iter() if local(x.tag) == container_name), None)
        if container is None:
            raise ValueError(f"{path}: missing {container_name}")
        for class_node in (x for x in container.iter() if local(x.tag) == "Class"):
            raw_number = class_node.attrib.get("classNumber")
            if not raw_number or not raw_number.isdigit():
                raise ValueError(f"{path}: class without numeric classNumber")
            class_number = int(raw_number)
            expected_kind = "goods" if class_number <= 34 else "services"
            if kind != expected_kind:
                raise ValueError(f"{path}: class {class_number} appears under {container_name}")
            classes_seen[kind].add(class_number)
            for item in class_node.iter():
                if local(item.tag) != "GoodOrService":
                    continue
                if item.attrib.get("deleted") == "deleted":
                    continue
                basic = item.attrib.get("basicNumber", "")
                if not re.fullmatch(r"\d{6}", basic):
                    raise ValueError(f"{path}: invalid basicNumber {basic!r} in class {class_number}")
                if basic in mapping and mapping[basic]["classNumber"] != class_number:
                    raise ValueError(f"{path}: basic number {basic} assigned to multiple classes")
                mapping[basic] = {"classNumber": class_number, "type": kind}
                class_counts[class_number] += 1
    if classes_seen["goods"] != set(range(1, 35)):
        raise ValueError(f"{path}: goods classes incomplete: {sorted(classes_seen['goods'])}")
    if classes_seen["services"] != set(range(35, 46)):
        raise ValueError(f"{path}: services classes incomplete: {sorted(classes_seen['services'])}")
    if not mapping:
        raise ValueError(f"{path}: taxonomy contains no active goods/services")
    return mapping, class_counts

def find_taxonomy(xml_files):
    matches = []
    for path in xml_files:
        try:
            root = ET.parse(path).getroot()
        except ET.ParseError:
            continue
        if local(root.tag) == "Taxonomy":
            matches.append(path)
    if len(matches) != 1:
        raise ValueError(f"Expected exactly one Taxonomy XML file, found {len(matches)}: {[str(x) for x in matches]}")
    return matches[0]

def parse_indications(path: Path, taxonomy):
    root = ET.parse(path).getroot()
    if local(root.tag) != "Indications":
        raise ValueError(f"{path}: expected Indications root")
    language = root.attrib.get("language") or re.search(r"-([a-z]{2})-indications-", path.name, re.I).group(1)
    if language not in {"en", "fr"}:
        raise ValueError(f"{path}: unexpected language {language!r}; do not silently publish an unreviewed language")
    for key, expected in (("edition", str(EDITION)), ("version", str(VERSION))):
        actual = root.attrib.get(key)
        if actual is not None and str(actual) != expected:
            raise ValueError(f"{path}: {key}={actual}, expected {expected}")
    date = root.attrib.get("dateInForce")
    if date and date != EFFECTIVE:
        raise ValueError(f"{path}: dateInForce={date}, expected {EFFECTIVE}")
    records = []
    master_by_basic = Counter()
    for entry in (x for x in root.iter() if local(x.tag) == "GoodOrService"):
        basic = entry.attrib.get("basicNumber", "")
        if basic not in taxonomy:
            raise ValueError(f"{path}: indication basic number {basic!r} absent from taxonomy")
        for child in list(entry):
            tag = local(child.tag)
            if tag not in {"Indication", "SynonymIndication"}:
                continue
            label_node = next((x for x in child.iter() if local(x.tag) == "Label"), None)
            label = text_of(label_node) if label_node is not None else ""
            if not label:
                raise ValueError(f"{path}: empty label for basic number {basic}")
            if tag == "Indication":
                master_by_basic[basic] += 1
            sort_node = next((x for x in child.iter() if local(x.tag) == "SortExpression"), None)
            alternates = [text_of(x) for x in child.iter() if local(x.tag) == "AlternateSortExpression" and text_of(x)]
            mapped = taxonomy[basic]
            records.append({
                "term": label,
                "classNumber": mapped["classNumber"],
                "basicNumber": basic,
                "type": mapped["type"],
                "language": language,
                "isSynonym": tag == "SynonymIndication",
                "sortExpression": text_of(sort_node) if sort_node is not None else "",
                "alternateSortExpressions": alternates,
                "status": "official",
            })
    if not records:
        raise ValueError(f"{path}: no indications found")
    duplicate_keys = set()
    for record in records:
        key = (record["basicNumber"], record["language"], " ".join(record["term"].casefold().split()))
        if key in duplicate_keys:
            raise ValueError(f"{path}: duplicate indication label for basic number {record['basicNumber']}: {record['term']}")
        duplicate_keys.add(key)
    expected = set(taxonomy)
    found = {r["basicNumber"] for r in records}
    missing, extra = sorted(expected - found), sorted(found - expected)
    if missing or extra:
        raise ValueError(f"{path}: taxonomy/indications mismatch; missing={len(missing)} extra={len(extra)}")
    missing_master = sorted(b for b in expected if master_by_basic[b] != 1)
    if missing_master:
        raise ValueError(f"{path}: each basic number must have exactly one master Indication; bad count for {len(missing_master)} numbers: {missing_master[:20]}")
    return language, records, {
        "file": path.name,
        "language": language,
        "basicNumbersInTaxonomy": len(expected),
        "basicNumbersWithIndications": len(found),
        "missingBasicNumbers": len(missing),
        "extraBasicNumbers": len(extra),
        "masterIndications": sum(master_by_basic.values()),
        "synonymIndications": sum(1 for r in records if r["isSynonym"]),
        "termRecords": len(records),
        "classCounts": {str(n): sum(1 for r in records if r["classNumber"] == n) for n in range(1, 46)},
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", required=True, type=Path)
    parser.add_argument("--inventory", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()
    xml_files = sorted(p for p in args.root.rglob("*.xml") if p.is_file())
    if not xml_files:
        raise ValueError(f"No XML files found beneath {args.root}")
    taxonomy_path = find_taxonomy(xml_files)
    taxonomy, taxonomy_class_counts = parse_taxonomy(taxonomy_path)
    indication_paths = []
    for path in xml_files:
        if "indications" in path.name.lower():
            indication_paths.append(path)
    if not indication_paths:
        # Root name check supports WIPO naming variations.
        for path in xml_files:
            try:
                if local(ET.parse(path).getroot().tag) == "Indications":
                    indication_paths.append(path)
            except ET.ParseError:
                pass
    if not indication_paths:
        raise ValueError("No WIPO Indications XML files found")
    all_records, language_reports, languages = [], [], set()
    for path in indication_paths:
        language, records, report = parse_indications(path, taxonomy)
        if language in languages:
            raise ValueError(f"Duplicate WIPO indication master file for language {language}")
        languages.add(language)
        all_records.extend(records)
        language_reports.append(report)
    if "en" not in languages:
        raise ValueError("English WIPO indications file is required for UK-facing product")
    all_records.sort(key=lambda x: (x["language"], x["classNumber"], x["term"].casefold(), x["basicNumber"], x["isSynonym"]))
    inventory = json.loads(args.inventory.read_text(encoding="utf-8"))
    source_files = inventory.get("sourceChecksums", [])
    if len(source_files) < 2 or any(not re.fullmatch(r"[a-f0-9]{64}", x.get("sha256", "")) for x in source_files):
        raise ValueError("Raw WIPO ZIP source checksum inventory is incomplete")
    report = {
        "edition": f"NCL {EDITION}-{VERSION}",
        "effectiveFrom": EFFECTIVE,
        "source": "World Intellectual Property Organization",
        "taxonomyFile": taxonomy_path.name,
        "taxonomyBasicNumbers": len(taxonomy),
        "classes": {"goods": 34, "services": 11, "total": 45},
        "languages": sorted(languages),
        "languageReconciliation": language_reports,
        "termRecords": len(all_records),
        "masterTerms": sum(1 for x in all_records if not x["isSynonym"]),
        "synonymTerms": sum(1 for x in all_records if x["isSynonym"]),
        "sourceChecksums": source_files,
        "rawXmlFileCount": len(xml_files),
        "reconciled": True,
        "reconciliationRules": [
            "WIPO taxonomy contains all 34 goods and 11 services classes",
            "Every active six-digit basic number maps to exactly one Nice class",
            "Every imported language has exactly the same basic-number set as the taxonomy",
            "Every basic number has exactly one master Indication per language",
            "SynonymIndication labels are retained separately from master labels",
            "All indication labels retain their WIPO basic number, class, language and sort metadata",
        ],
        "copyrightNotice": "Nice Classification data © World Intellectual Property Organization (WIPO). Source: authentic WIPO NCL 13-2026 master files. WIPO attribution is retained for public display.",
    }
    output = {
        "edition": report["edition"],
        "effectiveFrom": EFFECTIVE,
        "source": "WIPO",
        "completeTerms": True,
        "reconciled": True,
        "copyrightNotice": report["copyrightNotice"],
        "languages": sorted(languages),
        "sourceChecksums": source_files,
        "reconciliation": report,
        "terms": all_records,
    }
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    report_path = args.output.with_name("nice13-2026.reconciliation.json")
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"output": str(args.output), "terms": len(all_records), "languages": sorted(languages), "taxonomyBasicNumbers": len(taxonomy), "reconciled": True}, indent=2))

if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"NCL 13-2026 NORMALIZATION FAILED: {error}", file=sys.stderr)
        sys.exit(1)
