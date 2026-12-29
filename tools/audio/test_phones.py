"""Prüft die Regeln aus phones.py ohne Sprachmodell. Aufruf: python3 -m unittest discover -s tools/audio"""
import unittest

from phones import heard, reading, reading_key, runs, split_like_sherpa


class Sounds:
    """Stellt PhoneMap nach: Jede Silbe ist ihr eigener Laut."""

    def syl(self, base):
        return (base,)


def said(sentence, lex=None):
    """'你 nǐ | 好 hǎo' -> 'ni2 hao3'"""
    words = [(w.strip().split(' ', 1) + [''])[:2] for w in sentence.split('|')]
    return reading(words, lex or {}, Sounds())


def text(sentence, lex=None):
    return ' '.join(''.join(ph) if ph else part for part, ph in said(sentence, lex))


class Phones(unittest.TestCase):
    def test_leichte_silben(self):
        self.assertEqual(text('妈妈 mā ma'), 'ma1 ma5')
        self.assertEqual(text('一 yì | 年 nián'), 'yi4 nian2')

    def test_zwei_dritte_toene(self):
        self.assertEqual(text('你好 nǐ hǎo'), 'ni2 hao3')
        self.assertEqual(text('我 wǒ | 也 yě | 很 hěn | 好 hǎo'), 'wo2 ye3 hen2 hao3')
        self.assertEqual(text('你 nǐ | ， | 好 hǎo'), 'ni3 ， hao3')  # nicht über eine Pause hinweg

    def test_erhua(self):
        self.assertEqual(text('玩儿 wán r'), 'wanR2')

    def test_stimme_darf_nur_wenige_woerter_leichter_sprechen(self):
        lex = {'起来': ['qi', '3', 'lai', '5'], '过去': ['guo', '4', 'qu', '5'], '晚上': ['wan', '3', 'shang', '5']}
        self.assertEqual(text('起来 qǐ lái', lex), 'qi3 lai5')
        self.assertEqual(text('过去 guò qù', lex), 'guo4 qu4')
        self.assertEqual(text('晚上 wǎn shàng', lex), 'wan3 shang4')

    def test_eintraege_fuers_woerterbuch(self):
        parts = runs(said('我 wǒ | 们 men | ， | 走 zǒu'))
        self.assertEqual([t for t, _ in parts], ['我们', '走'])
        long = runs(said(' | '.join('一 yī' for _ in range(12))))
        self.assertEqual([len(t) for t, _ in long], [10, 2])
        self.assertEqual(heard('我们，走', dict(parts)), ['wo', '3', 'men', '5', 'zou', '3'])

    def test_laengstes_wort_zuerst(self):
        self.assertEqual(split_like_sherpa('我们走', {'我们': [], '我们走': []}), [(0, 3)])

    def test_schluessel_haengt_nur_an_der_lesart(self):
        self.assertEqual(reading_key(said('银行 yín háng')), reading_key(said('银 yín | 行 háng')))
        self.assertNotEqual(reading_key(said('行 háng')), reading_key(said('行 xíng')))


if __name__ == '__main__':
    unittest.main()
