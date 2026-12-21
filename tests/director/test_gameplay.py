import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools' / 'director'))
from gameplay import keyed, order_result


def one(order, bought):
    return {'role':'ranger', 'stance':0, 'seed':1, 'chapter':0, 'stage':'victory',
            'waves':[{}, {'shown':list(order), 'quality':[[ord(i),0] for i in order],
                          'bought':bought, 'firstExtra':57.1}]}


class GameplaySamples(unittest.TestCase):
    def test_position_bias(self):
        old = keyed([one('abcd','c')],1)
        self.assertEqual(order_result(old,keyed([one('bcda','d')],1)), (0,[57.1]))
        self.assertEqual(order_result(old,keyed([one('bcda','c')],1)), (1,[57.1]))

    def test_quality_follows_item(self):
        old = keyed([one('abcd','c')],1)
        broken = one('bcda','c')
        broken['waves'][1]['quality'][2][0] += 1
        with self.assertRaisesRegex(ValueError, 'wrong rotation'):
            order_result(old,keyed([broken],1))
        with self.assertRaisesRegex(ValueError, 'invalid choice'):
            order_result(old,keyed([one('bcda',None)],1))

    def test_unique_completed_runs(self):
        r = one('abcd','a')
        with self.assertRaises(ValueError):
            keyed([r,r],2)
        with self.assertRaises(ValueError):
            keyed([dict(r,stage='shop')],1)
        with self.assertRaises(ValueError):
            order_result(keyed([r],1),keyed([dict(r,seed=4)],1))
