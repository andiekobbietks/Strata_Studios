import tempfile
import unittest
from pathlib import Path
import importlib.util

SPEC = importlib.util.spec_from_file_location("nice_normalizer", Path(__file__).with_name("normalize-nice13-wipo.py"))
normalizer = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(normalizer)

class Nice13NormalizerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        goods = "".join(f'<Class classNumber="{n}"><Group groupNumber="{n}.1"><GoodOrService basicNumber="{n:02d}0001"/></Group></Class>' for n in range(1, 35))
        services = "".join(f'<Class classNumber="{n}"><Group groupNumber="{n}.1"><GoodOrService basicNumber="{n:02d}0001"/></Group></Class>' for n in range(35, 46))
        taxonomy = f'<Taxonomy dateInForce="2026-01-01"><VersionInformation><Edition>13</Edition><Version>2026</Version></VersionInformation><ClassesOfGoods>{goods}</ClassesOfGoods><ClassesOfServices>{services}</ClassesOfServices></Taxonomy>'
        self.taxonomy_path = self.root / "taxonomy.xml"
        self.taxonomy_path.write_text(taxonomy, encoding="utf-8")
        self.mapping, _ = normalizer.parse_taxonomy(self.taxonomy_path)

    def tearDown(self):
        self.temp.cleanup()

    def test_maps_all_45_classes_and_preserves_synonyms(self):
        entries = []
        for basic, details in self.mapping.items():
            entries.append(f'<GoodOrService basicNumber="{basic}"><Indication><Label>official term {basic}</Label><SortExpression>official</SortExpression></Indication><SynonymIndication><Label>alternate term {basic}</Label></SynonymIndication></GoodOrService>')
        path = self.root / "20260101-en-indications-20260715.xml"
        path.write_text('<Indications edition="13" version="2026" dateInForce="2026-01-01" language="en">' + ''.join(entries) + '</Indications>', encoding="utf-8")
        language, records, report = normalizer.parse_indications(path, self.mapping)
        self.assertEqual(language, "en")
        self.assertEqual(len(records), 90)
        self.assertEqual(report["missingBasicNumbers"], 0)
        self.assertEqual(sum(1 for item in records if item["isSynonym"]), 45)
        self.assertEqual({item["classNumber"] for item in records}, set(range(1, 46)))

    def test_rejects_indication_missing_from_taxonomy(self):
        path = self.root / "20260101-en-indications-20260715.xml"
        path.write_text('<Indications edition="13" version="2026" dateInForce="2026-01-01" language="en"><GoodOrService basicNumber="999999"><Indication><Label>unknown</Label></Indication></GoodOrService></Indications>', encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "absent from taxonomy"):
            normalizer.parse_indications(path, self.mapping)

    def test_rejects_wrong_edition(self):
        path = self.root / "taxonomy-wrong.xml"
        path.write_text('<Taxonomy><VersionInformation><Edition>12</Edition><Version>2026</Version></VersionInformation></Taxonomy>', encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "expected NCL"):
            normalizer.parse_taxonomy(path)

if __name__ == "__main__":
    unittest.main()
