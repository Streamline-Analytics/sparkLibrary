import base64
import hashlib
import json
from pathlib import Path
import re
import unittest

from build import inventory, render


class LibraryTests(unittest.TestCase):
    def setUp(self):
        path = Path(__file__).with_name("example.json")
        self.data = json.loads(path.read_text(encoding="utf-8"))

    def test_example_compiles(self):
        page = render(self.data)
        self.assertNotIn("__APP__", page)
        self.assertNotIn("__STYLE__", page)
        app = page.split("<script>")[1].split("</script>")[0]
        digest = base64.b64encode(hashlib.sha256(app.encode()).digest()).decode()
        self.assertIn(f"script-src 'sha256-{digest}'", page)
        self.assertIn("connect-src 'none'", page)

    def test_book_icons_are_embedded(self):
        page = render(self.data)
        self.assertIn("img-src data:", page)
        for ext, mime in [("png", "image/png"), ("svg", "image/svg+xml")]:
            raw = Path(__file__).with_name(f"favicon.{ext}").read_bytes()
            encoded = base64.b64encode(raw).decode()
            self.assertIn(f'data:{mime};base64,{encoded}"', page)

    def test_data_stays_data(self):
        title = "</script><script>alert(1)</script>"
        self.data["recipes"][0]["title"] = title
        self.data["folders"][0]["extra"] = "do-not-export"
        result = render(self.data)
        self.assertNotIn(title, result)
        self.assertNotIn("do-not-export", result)
        match = re.search(r'application/json">(.+?)</script>', result)
        self.assertEqual(json.loads(match.group(1))["recipes"][0]["title"], title)

    def test_duplicate_path(self):
        files = self.data["folders"][0]["files"]
        files.append(["CONFIG.json", 0, None])
        with self.assertRaisesRegex(ValueError, "Duplicate file"):
            inventory(self.data)

    def test_bad_reference(self):
        self.data["recipes"][0]["folders"].append("unknown")
        with self.assertRaisesRegex(ValueError, "Unknown NAS"):
            inventory(self.data)

    def test_wrong_company(self):
        self.data["recipes"][0]["company"] = "Unrelated lab"
        with self.assertRaisesRegex(ValueError, "company"):
            inventory(self.data)

    def test_local_replica_does_not_duplicate_inventory(self):
        data = inventory(self.data)
        self.assertEqual(len(data["local"]), 1)
        self.assertEqual(len(data["folders"]), 3)
        self.assertEqual(sum(f[1] for row in data["folders"] for f in row["files"]), 8950002450)

    def test_invalid_inputs(self):
        for field, value in [("rev", "bad"), ("pin", "bad")]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                inventory({**self.data, "folders": [{**self.data["folders"][0], field: value}]})
        for entry in [["../a", 1, None], ["a", -3, None], ["a", 1, "broken"]]:
            with self.subTest(entry=entry), self.assertRaises(ValueError):
                self.data["folders"][0]["files"] = [entry]
                inventory(self.data)


if __name__ == "__main__":
    unittest.main()
