import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import hashlib

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools' / 'director'))
import coord
import verify
import matrix


class Contracts(unittest.TestCase):
    def test_ownership(self):
        for name, expected in [('session.js','Engineering'), ('index.html','Director'),
                               ('passage.js','Visual'), ('journey.js','World'),
                               ('battle.js','Gameplay'), ('balance-check.cjs','QA')]:
            self.assertEqual(coord.owner('citadel/'+name), expected)

    def test_local_changes(self):
        with patch.object(coord, 'git', return_value=' M file with spaces\0?? new.js\0D  old.js\0'):
            self.assertEqual(coord.pending('.'), {'file with spaces','new.js','old.js'})

    def test_no_unreviewed_files_or_bad_hashes(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root/'assets').mkdir()
            checksum = hashlib.sha256(b'good').hexdigest()[:16]
            asset = root / 'assets' / ('game.'+checksum+'.js')
            (root/'index.html').write_text('<meta name="application-version" content="'+verify.VERSION+'">assets/'+asset.name)
            (root/'licenses.txt').write_text('License')
            with self.assertRaises(ValueError):
                verify.verify_dist(root)
            asset.write_text('wrong')
            with self.assertRaises(ValueError):
                verify.verify_dist(root)
            asset.write_text('good')
            verify.verify_dist(root)
            (root/'save.json').write_text('{}')
            with self.assertRaises(ValueError):
                verify.verify_dist(root)

    def test_balanced_sampling(self):
        self.assertEqual(len(matrix.ROLES) * 3 * len(matrix.LEVELS) * 5, 300)
        self.assertEqual(matrix.PRESETS['release'] * 300, 30000)
        self.assertEqual(matrix.PRESETS['beta'] * 300, 1500)


if __name__ == '__main__':
    unittest.main()
