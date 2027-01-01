"""Spricht einzelne Wörter zum Antippen (ADR 0005, Nachtrag 31.12.).

Allein trifft Kokoro die Töne oft nicht: 飞机 fällt ab wie fèi jì. Darum steht das Wort mitten in einem Satz und wird danach herausgeschnitten.

- Wo geschnitten wird, sagt das Modell selbst: Seine zweite Ausgabe ist die Dauer jedes Lauts (satz.py).
- Kokoro schiebt manchmal ein „äh“ vor das Wort, aus 平凡 wird 无平凡. Töne und Länge stimmen trotzdem. Darum hört eine Spracherkennung jeden
  Satz nach: Zwischen „请跟我说“ und „再说一遍“ müssen genau so viele Silben stehen, wie das Wort hat.
- Bei etwa jedem hundertsten Wort klingt das in keinem Tempo klar. Dann hilft oft ein anderer Satz drumherum (`wordInstead` in voice.json).
"""
import re

import numpy as np

from phones import reading
from satz import BEAT, RATE, STEP, Kokoro, levels, quietest

QUIET = 0.03  # So leise ist eine Pause höchstens, gemessen an der lautesten Stelle des Worts.
SLOW = (0.85, 0.8)  # Vor einem Zischlaut wie in 洗 wird es manchmal erst bei diesem Tempo still genug zum Schneiden.
MARKS = {'。': '.', '，': ',', '…': '…', ' ': ' '}  # Satzzeichen, wie Kokoro sie kennt


class NoPause(Exception):
    """Vor oder hinter dem Wort war es nirgends still genug, um sauber zu schneiden."""


def spoken(words):
    """Nur die Zeichen, die man hört, ohne Satzzeichen."""
    return ''.join(w for w, p in words if p)


class WordSpeaker(Kokoro):
    def __init__(self, kokoro, asr, frames, lex, pmap):
        """`frames`: die Sätze drumherum, je was vor und was hinter dem Wort steht. Der erste ist der übliche."""
        super().__init__(kokoro, asr, lex, pmap)
        self.frames = frames

    def sounds(self, words, frame=0):
        """Der ganze Satz als Laute. Leichte Silben (LIGHT in phones.py) gibt es nur in echten Sätzen: 一个 allein ist yí gè."""
        before, after = self.frames[frame]
        return reading([*before, *words, *after], self.lex, self.pmap, light=())

    def sentence(self, sid, words, speed, frame=0):
        """Spricht den Satz. Dazu die Zeitpunkte in Samples: Ende von 说, Anfang des Worts, Anfang seines letzten Lauts, Anfang von 再."""
        start = sum(len(w) for w, _ in self.frames[frame][0])
        end = start + sum(len(w) for w, _ in words)
        sounds, at, pos = [], {}, 0
        for part, ph in self.sounds(words, frame):
            if pos < start and not ph:
                at.setdefault('pause', len(sounds))
            elif start <= pos < end:
                at.setdefault('word', len(sounds))
            elif pos >= end and ph:
                at.setdefault('again', len(sounds))
            sounds += ph or [MARKS[part]]
            pos += len(part)
            if pos == end:
                at['last'] = len(sounds) - 1
        x, times = self.run(sid, sounds, speed)
        return x, [times[at[k]] for k in ('pause', 'word', 'last', 'again')]

    def extra(self, x, words, frame=0):
        """Wie viele Silben die Spracherkennung zu viel oder zu wenig hört. Das 儿 in 哪儿 schreibt sie mal mit und mal nicht. Eine einzelne
        kurze Silbe wie 踢 oder 低 überhört sie oft ganz, auch wenn sie deutlich zu messen ist. Darum zählt dort nur, was zu viel ist."""
        word, text, (before, after) = spoken(words), self.heard(x), map(spoken, self.frames[frame])
        between = re.search(before[-3:] + '(.*)' + after[:2], text)  # Ein „äh“ am Rand des Satzes ist nicht in der Aufnahme.
        got = len(between[1]) if between else len(text) - len(before + after)
        least = len(word) - word[1:].count('儿') if len(word) > 1 else 0
        return max(got - len(word), least - got, 0)

    def speak(self, sid, words, speed, frame=0):
        """Ein Wort: Samples, vorn und hinten 100 ms Stille, und wie viele Silben zu viel oder zu wenig zu hören sind."""
        if self.model is None:
            self.load()
        x, (pause, word, last, again) = self.sentence(sid, words, speed, frame)
        peaks = levels(x)
        # Weiche Laute wie l, m, y und Vokale setzen bis zu 225 ms vor ihrem Takt ein, manchmal noch vor dem der Pause.
        first, before = quietest(peaks, pause - 4 * BEAT, word + 2 * BEAT)
        final, behind = quietest(peaks, last, again)
        top = peaks[first // STEP:final // STEP].max(initial=0)
        if max(before, behind) > QUIET * top or final - first < 2 * BEAT:
            raise NoPause
        y, fade = x[first:final].copy(), np.linspace(0, 1, 2 * STEP, dtype=np.float32)
        y[:len(fade)] *= fade
        y[-len(fade):] *= fade[::-1]
        silence = np.zeros(RATE // 10, dtype=np.float32)
        return np.concatenate([silence, y, silence]), self.extra(x, words, frame)
