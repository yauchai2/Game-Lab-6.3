"""Exercise a pinned, isolated website tree. Never create a commit or contact GitHub."""
import hashlib
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools' / 'director'))
import pages_plan


class PagesPlan(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        data = b'test'
        self.asset = 'assets/crew.'+hashlib.sha256(data).hexdigest()[:16]+'.js'
        (self.folder / 'assets').mkdir()
        (self.folder / self.asset).write_bytes(data)
        v = '<meta name="application-version" content="'+pages_plan.VERSION+'">'
        meta = '<meta name="farbound-channel" content="beta"><meta name="farbound-guest" content="join.html">'
        (self.folder / 'index.html').write_text(v+meta+self.asset)
        (self.folder / 'join.html').write_text(v+'<main data-guest></main>')
        (self.folder / 'licenses.txt').write_text('Example notice')
        self.site = self.folder.parent
        self.live = {'farbound/index.html', 'farbound/beta/index.html', 'farbound/beta/skills/index.html',
                     'farbound/dev/index.html', 'farbound/beta/assets/previous.0000000000000000.js'}
        mock = patch.object(pages_plan, 'git', self.git)
        mock.start()
        self.addCleanup(mock.stop)

    def git(self, command, *argv, repo=pages_plan.ROOT):
        if repo == self.site:
            if command == 'rev-parse':
                return 'old-site'
            if command == 'ls-tree':
                return '\n'.join('100644 blob abc\t'+name for name in self.live)
            if command == 'hash-object':
                self.assertNotIn('-w', argv)
                return 'def'
        self.assertEqual((repo, command, argv), (pages_plan.ROOT, 'rev-parse', ('HEAD',)))
        return 'source'

    def plan(self, target='beta'):
        return pages_plan.compare(self.folder, target, 'old-site', self.site)

    def test_compare_preserves_other_channels_and_old_files(self):
        plan = self.plan()
        self.assertEqual([row['path'] for row in plan['changes']], [
            'farbound/beta/'+x for x in (self.asset, 'licenses.txt', 'join.html', 'index.html')])
        self.assertEqual([row['previous'] for row in plan['changes']], [None, None, None, 'abc'])
        self.assertEqual(plan['source_checkout'], 'source')
        self.assertEqual(plan['previous_pages'], 'old-site')

    def test_refuse_wrong_channel_legacy_redirect_and_overwriting_assets(self):
        for target in ('production', 'preview'):
            with self.assertRaisesRegex(ValueError, 'wrong save channel'):
                self.plan(target)
        self.live.add('farbound/beta/'+self.asset)
        with self.assertRaisesRegex(ValueError, 'immutable asset collision'):
            self.plan()
        self.live = {'index.html', 'farbound/index.html'}
        with self.assertRaisesRegex(ValueError, 'redirect'):
            self.plan()


if __name__ == '__main__':
    unittest.main()
