#!/usr/bin/env bash
# Lädt das Sprachmodell (Kokoro v1.1-zh, Apache 2.0) und zwei Erkennungsmodelle (Paraformer: Prüfung und Zeitmarken).
# Ziel: $DUDU_TTS_DIR oder ~/.cache/dudu-tts. Wird nur für tools/audio/make-audio.py gebraucht, nicht für die App.
set -euo pipefail
DIR="${DUDU_TTS_DIR:-$HOME/.cache/dudu-tts}"
mkdir -p "$DIR"
BASE=https://github.com/k2-fsa/sherpa-onnx/releases/download
get() { [ -d "$DIR/$2" ] || curl -fsSL "$BASE/$1/$2.tar.bz2" | tar xj -C "$DIR"; }
get tts-models kokoro-multi-lang-v1_1
get asr-models sherpa-onnx-paraformer-zh-int8-2025-10-07
get asr-models sherpa-onnx-paraformer-zh-2023-09-14   # mit Zeitstempeln, für make-timing.py (Mitlesen)
echo "Modelle in $DIR"
