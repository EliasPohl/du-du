#!/usr/bin/env python3
"""Prüft satz.py mit gerechneten Tönen, ohne Stimme: python3 tools/audio/test_satz.py"""
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from satz import RATE, Speaker, surplus  # noqa: E402


def tone(seconds, loud):
    return (loud * np.sin(2 * np.pi * 200 * np.arange(int(seconds * RATE)) / RATE)).astype(np.float32)


class Surplus(unittest.TestCase):
    def test_zu_viel_und_zu_wenig(self):
        self.assertEqual(surplus('妈妈还在等他', '妈妈还在等他哦'), 1)
        self.assertEqual(surplus('三个包子十个饺子', '三个包子鱼十个饺子'), 1)
        self.assertEqual(surplus('早上好', '自早上好吗'), 2)
        self.assertEqual(surplus('你去哪里', '你去里'), 1)
        self.assertEqual(surplus('你好', ''), 2)

    def test_verwechselt_ist_nicht_zu_viel(self):
        self.assertEqual(surplus('小月笑了', '叫月小了'), 0)
        self.assertEqual(surplus('她好看吗', '他好看嘛'), 0)

    def test_das_r_am_ende_schreibt_die_erkennung_nicht_immer(self):
        self.assertEqual(surplus('你在哪儿', '你在哪'), 0)
        self.assertEqual(surplus('女儿来了', '女儿来了'), 0)


class Tidy(unittest.TestCase):
    """Ein Satz aus zwei Teilen: je eine laute Silbe von 0,5 Sekunden, deren letzter Laut nach 0,45 Sekunden beginnt, dann ein Nachklang."""

    def setUp(self):
        part = np.concatenate([tone(0.5, 0.5), tone(0.4, 0.14), np.zeros(int(0.6 * RATE), dtype=np.float32)])
        at = lambda s: int(s * RATE)  # noqa: E731
        self.x, self.gaps = np.concatenate([part, part]), [(None, at(0.1)), (at(0.45), at(1.6)), (at(1.95), None)]

    def parts(self, tail=None):
        y = Speaker.tidy(Speaker, self.x, self.gaps, 0.6, tail)
        loud = np.abs(y[:len(y) // 240 * 240]).reshape(-1, 240).max(axis=1)  # je 10 ms
        return y, [int(n) for n in np.flatnonzero(loud > 0.03)]

    def test_nachklang_bleibt_ohne_tail(self):
        _, loud = self.parts()
        self.assertGreater(max(n for n in loud if n < 100), 60)

    def test_tail_blendet_den_nachklang_aus(self):
        for tail in (0.1, 0):
            y, loud = self.parts(tail)
            self.assertLessEqual(max(n for n in loud if n < 100), 45 + tail * 100)
            self.assertAlmostEqual(float(y[-1]), 0, places=3)

    def test_die_pause_dazwischen_ist_still(self):
        for tail in (None, 0.1, 0):
            y, loud = self.parts(tail)
            gap = max(b - a for a, b in zip(loud, loud[1:]))
            self.assertGreaterEqual(gap, 55)
            self.assertLessEqual(gap, 75)


if __name__ == '__main__':
    unittest.main()
