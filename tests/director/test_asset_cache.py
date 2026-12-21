import gzip
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'citadel'))
import web


class ModelCache(unittest.TestCase):
    def test_model_block_ignores_host_os_tag(self):
        compress = gzip.compress

        def host_tagged(*args, **kwargs):
            data = compress(*args, **kwargs)
            return data[:9] + b'\x13' + data[10:]

        normal = web.model_block({})
        with patch.object(web.gzip, 'compress', side_effect=host_tagged):
            other = web.model_block({})
        self.assertEqual(normal, other)
        self.assertEqual(other[9], 255)
        self.assertEqual(gzip.decompress(other), b'[{},[]]\n')
