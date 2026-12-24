#!/usr/bin/env python3
"""
KidsLab Diversified Original BGM Library Generator.
Generates 10 distinct, seamless-looping stereo WAV tracks using physical-modeling
and harmonic DSP synthesis (Karplus-Strong strings, modal mallets, breath winds,
electric piano, glass harmonica, soft percussion) with circular tail-wrapping
for mathematically seamless loop boundaries.

Run via scripts/bgm/build-library.sh to also normalize loudness and encode to OGG Vorbis.
"""
import argparse
import json
import math
import os
import sys
import numpy as np
from scipy.signal import butter, lfilter, sosfilt

SR = 44100


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def add_wrap(buf, start, clip, pan=0.0, gain=1.0):
    """Add mono or stereo clip into stereo buffer with circular wrap-around."""
    n = buf.shape[0]
    m = clip.shape[0]
    if m == 0:
        return
    if clip.ndim == 1:
        angle = (pan + 1.0) * 0.25 * math.pi
        lg = math.cos(angle) * gain
        rg = math.sin(angle) * gain
        st = np.column_stack((clip * lg, clip * rg))
    else:
        st = clip * gain
    start = int(start) % n
    end = start + m
    if end <= n:
        buf[start:end] += st
    else:
        first = n - start
        buf[start:] += st[:first]
        rem = m - first
        # Handle clips potentially longer than buffer
        idx = first
        while rem > 0:
            take = min(rem, n)
            buf[:take] += st[idx:idx + take]
            idx += take
            rem -= take


def lowpass(sig, cutoff, order=2):
    nyq = 0.5 * SR
    wc = min(max(cutoff / nyq, 0.001), 0.99)
    sos = butter(order, wc, btype="low", output="sos")
    return sosfilt(sos, sig)


def bandpass(sig, lo, hi, order=2):
    nyq = 0.5 * SR
    w1 = min(max(lo / nyq, 0.001), 0.98)
    w2 = min(max(hi / nyq, w1 + 0.002), 0.99)
    sos = butter(order, [w1, w2], btype="band", output="sos")
    return sosfilt(sos, sig)


def highpass(sig, cutoff, order=2):
    nyq = 0.5 * SR
    wc = min(max(cutoff / nyq, 0.001), 0.99)
    sos = butter(order, wc, btype="high", output="sos")
    return sosfilt(sos, sig)


# ---------------- Instrument Voices ----------------

def karplus_pluck(midi, dur, rng, brightness=0.55, decay=0.994, pluck_pos=0.22, vel=1.0):
    """Karplus-Strong plucked string with pluck-position comb and warm body."""
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    if n < 16:
        return np.zeros(0)
    period = max(2, int(round(SR / freq)))
    # Filtered noise excitation
    exc = rng.uniform(-1.0, 1.0, period)
    exc = lowpass(exc, min(1400 + brightness * 6000, 12000), order=1)
    # Pluck position comb
    shift = max(1, int(period * pluck_pos))
    exc = exc - 0.55 * np.roll(exc, shift)
    exc -= np.mean(exc)
    peak = np.max(np.abs(exc)) + 1e-9
    exc = exc / peak

    out = np.zeros(n, dtype=np.float64)
    out[:period] = exc
    # Vectorized block-by-block KS recursion (each block depends only on previous period)
    b = 0.5 * (1.0 + brightness * 0.35)
    a = 1.0 - b
    pos = period
    while pos < n:
        end = min(pos + period, n)
        chunk_len = end - pos
        prev = out[pos - period:pos - period + chunk_len]
        prev_m1 = np.empty_like(prev)
        prev_m1[0] = out[pos - period - 1] if (pos - period - 1) >= 0 else 0.0
        if chunk_len > 1:
            prev_m1[1:] = prev[:-1]
        out[pos:end] = decay * (b * prev + a * prev_m1)
        pos = end

    # Gentle attack & release envelope
    t = np.arange(n) / SR
    att = np.minimum(1.0, t / 0.004)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.06))
    out = out * att * rel * vel
    return out


def marimba_note(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    # Fundamental + wooden 4th harmonic (3.98x) + soft mallet click
    env1 = np.exp(-t * 5.2) * (1.0 - np.exp(-t / 0.003))
    env2 = np.exp(-t * 18.0) * (1.0 - np.exp(-t / 0.002))
    env3 = np.exp(-t * 45.0)
    sig = (
        0.78 * np.sin(2 * math.pi * freq * t) * env1
        + 0.24 * np.sin(2 * math.pi * (freq * 3.98) * t) * env2
        + 0.08 * np.sin(2 * math.pi * (freq * 9.2) * t) * env3
    )
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.04))
    return sig * rel * vel


def vibraphone_note(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    trem = 1.0 - 0.14 * np.sin(2 * math.pi * 5.1 * t)
    env1 = np.exp(-t * 2.1) * (1.0 - np.exp(-t / 0.005))
    env2 = np.exp(-t * 8.5) * (1.0 - np.exp(-t / 0.003))
    sig = (
        0.76 * np.sin(2 * math.pi * freq * t) * env1 * trem
        + 0.22 * np.sin(2 * math.pi * (freq * 4.0) * t) * env2
        + 0.06 * np.sin(2 * math.pi * (freq * 10.0) * t) * np.exp(-t * 22.0)
    )
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.08))
    return sig * rel * vel


def celesta_bell(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    env1 = np.exp(-t * 3.4) * (1.0 - np.exp(-t / 0.003))
    env2 = np.exp(-t * 9.0)
    env3 = np.exp(-t * 16.0)
    sig = (
        0.65 * np.sin(2 * math.pi * freq * t) * env1
        + 0.25 * np.sin(2 * math.pi * (freq * 2.0) * t) * env2
        + 0.12 * np.sin(2 * math.pi * (freq * 3.01) * t) * env3
        + 0.06 * np.sin(2 * math.pi * (freq * 5.4) * t) * np.exp(-t * 28.0)
    )
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.06))
    return sig * rel * vel


def steelpan_note(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    # Steelpan characteristic: bright octave + 12th + gentle FM shimmer
    mod = 0.25 * np.exp(-t * 14.0) * np.sin(2 * math.pi * freq * 2.0 * t)
    env1 = np.exp(-t * 3.8) * (1.0 - np.exp(-t / 0.004))
    env2 = np.exp(-t * 6.5) * (1.0 - np.exp(-t / 0.004))
    env3 = np.exp(-t * 13.0)
    sig = (
        0.58 * np.sin(2 * math.pi * freq * t + mod) * env1
        + 0.30 * np.sin(2 * math.pi * (freq * 2.002) * t) * env2
        + 0.14 * np.sin(2 * math.pi * (freq * 2.996) * t) * env3
    )
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.05))
    return sig * rel * vel


def rhodes_ep(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    # Classic Rhodes tine FM + warm body
    tine = np.sin(2 * math.pi * freq * 7.0 * t) * np.exp(-t * 18.0) * 0.18
    body = np.sin(2 * math.pi * freq * t + tine) * np.exp(-t * 1.65)
    harm2 = 0.20 * np.sin(2 * math.pi * freq * 2.0 * t) * np.exp(-t * 3.8)
    harm3 = 0.07 * np.sin(2 * math.pi * freq * 3.0 * t) * np.exp(-t * 7.0)
    att = 1.0 - np.exp(-t / 0.006)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.09))
    return (body + harm2 + harm3) * att * rel * vel


def felt_piano(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    att = 1.0 - np.exp(-t / 0.012)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.14))
    sig = (
        0.65 * np.sin(2 * math.pi * freq * t) * np.exp(-t * 1.3)
        + 0.24 * np.sin(2 * math.pi * freq * 2.0 * t) * np.exp(-t * 2.8)
        + 0.09 * np.sin(2 * math.pi * freq * 3.0 * t) * np.exp(-t * 5.2)
        + 0.03 * np.sin(2 * math.pi * freq * 4.0 * t) * np.exp(-t * 8.5)
    )
    return sig * att * rel * vel


def flute_note(midi, dur, rng, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    vib = 1.0 + 0.0055 * np.sin(2 * math.pi * 5.0 * t) * np.minimum(1.0, t / 0.22)
    phase = 2 * math.pi * np.cumsum(freq * vib) / SR
    att = np.minimum(1.0, t / 0.075)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.09))
    env = att * rel
    tone = (
        0.74 * np.sin(phase)
        + 0.20 * np.sin(2 * phase)
        + 0.05 * np.sin(3 * phase)
    )
    breath = bandpass(rng.normal(0, 1, n), max(300, freq * 0.8), min(8000, freq * 3.2), order=2)
    breath_env = (np.exp(-t * 10.0) * 0.16 + 0.04) * env
    return (tone * env + breath * breath_env) * vel


def accordion_chord(midis, dur, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    att = np.minimum(1.0, t / 0.055)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.08))
    bellows = (0.88 + 0.12 * np.sin(2 * math.pi * 1.8 * t)) * att * rel
    sig = np.zeros(n)
    for m in midis:
        f = midi_to_hz(m)
        for detune in (0.9985, 1.0015):
            # Band-limited warm reed wave (odd + even harmonics)
            fd = f * detune
            w = (
                0.55 * np.sin(2 * math.pi * fd * t)
                + 0.28 * np.sin(2 * math.pi * 2 * fd * t)
                + 0.14 * np.sin(2 * math.pi * 3 * fd * t)
                + 0.06 * np.sin(2 * math.pi * 4 * fd * t)
            )
            sig += w
    sig /= max(1, len(midis) * 2.0)
    sig = lowpass(sig, 2200, order=2)
    return sig * bellows * vel


def shimmer_pad(midis, dur, vel=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    att = np.minimum(1.0, t / 0.45)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.55))
    env = att * rel
    left = np.zeros(n)
    right = np.zeros(n)
    for i, m in enumerate(midis):
        f = midi_to_hz(m)
        f1 = f * 0.9975
        f2 = f * 1.0025
        w1 = 0.65 * np.sin(2 * math.pi * f1 * t) + 0.25 * np.sin(2 * math.pi * 2 * f1 * t) + 0.10 * np.sin(2 * math.pi * 3 * f1 * t)
        w2 = 0.65 * np.sin(2 * math.pi * f2 * t) + 0.25 * np.sin(2 * math.pi * 2 * f2 * t) + 0.10 * np.sin(2 * math.pi * 3 * f2 * t)
        if i % 2 == 0:
            left += w1
            right += w2
        else:
            left += w2
            right += w1
    scale = 1.0 / max(1, len(midis))
    left = lowpass(left * scale, 1800, order=2) * env * vel
    right = lowpass(right * scale, 1800, order=2) * env * vel
    return np.column_stack((left, right))


def glass_harmonica(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    att = np.minimum(1.0, t / 0.08)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.18))
    shimmer = 1.0 + 0.08 * np.sin(2 * math.pi * 3.8 * t)
    sig = (
        0.78 * np.sin(2 * math.pi * freq * t)
        + 0.16 * np.sin(2 * math.pi * freq * 2.756 * t) * np.exp(-t * 3.5)
        + 0.06 * np.sin(2 * math.pi * freq * 5.404 * t) * np.exp(-t * 7.5)
    )
    return sig * shimmer * att * rel * vel


def synth_pluck(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    # Clean modern harmonic pluck with decaying brightness
    env = np.exp(-t * 6.5) * (1.0 - np.exp(-t / 0.003))
    bright = np.exp(-t * 16.0)
    sig = (
        0.60 * np.sin(2 * math.pi * freq * t)
        + 0.25 * np.sin(2 * math.pi * 2 * freq * t) * (0.3 + 0.7 * bright)
        + 0.12 * np.sin(2 * math.pi * 3 * freq * t) * bright
        + 0.06 * np.sin(2 * math.pi * 4 * freq * t) * (bright ** 2)
    )
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.04))
    return sig * env * rel * vel


def warm_bass(midi, dur, vel=1.0):
    freq = midi_to_hz(midi)
    n = int(dur * SR)
    t = np.arange(n) / SR
    att = 1.0 - np.exp(-t / 0.01)
    dec = np.exp(-t * 2.8)
    rel = np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.06))
    sig = (
        0.78 * np.sin(2 * math.pi * freq * t)
        + 0.18 * np.sin(2 * math.pi * 2 * freq * t) * np.exp(-t * 5.0)
        + 0.04 * np.sin(2 * math.pi * 3 * freq * t) * np.exp(-t * 9.0)
    )
    return sig * att * dec * rel * vel


# ---------------- Soft Percussion ----------------

def perc_kick(vel=1.0):
    n = int(0.18 * SR)
    t = np.arange(n) / SR
    f = 46.0 + 78.0 * np.exp(-t * 36.0)
    phase = 2 * math.pi * np.cumsum(f) / SR
    return np.sin(phase) * np.exp(-t * 16.0) * vel


def perc_hand_drum(vel=1.0, pitch=115.0):
    n = int(0.22 * SR)
    t = np.arange(n) / SR
    f = pitch + 55.0 * np.exp(-t * 28.0)
    phase = 2 * math.pi * np.cumsum(f) / SR
    return (np.sin(phase) * 0.8 + 0.2 * np.sin(phase * 1.58)) * np.exp(-t * 12.0) * vel


def perc_woodblock(vel=1.0, pitch=880.0):
    n = int(0.075 * SR)
    t = np.arange(n) / SR
    sig = (
        0.7 * np.sin(2 * math.pi * pitch * t)
        + 0.3 * np.sin(2 * math.pi * (pitch * 1.48) * t)
    ) * np.exp(-t * 55.0)
    return sig * vel


def perc_shaker(rng, vel=1.0, dur=0.055):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = bandpass(rng.normal(0, 1, n), 4500, 11000, order=2)
    env = np.sin(math.pi * t / dur) ** 1.5 * np.exp(-t * 22.0)
    return noise * env * vel


def perc_brush(rng, vel=1.0):
    n = int(0.11 * SR)
    t = np.arange(n) / SR
    noise = bandpass(rng.normal(0, 1, n), 1800, 7500, order=2)
    env = (1.0 - np.exp(-t / 0.006)) * np.exp(-t * 22.0)
    return noise * env * vel


def perc_rim(vel=1.0):
    n = int(0.045 * SR)
    t = np.arange(n) / SR
    sig = (
        0.55 * np.sin(2 * math.pi * 1650 * t)
        + 0.45 * np.sin(2 * math.pi * 430 * t)
    ) * np.exp(-t * 85.0)
    return sig * vel


# ---------------- Seamless Loop Stereo Reverb ----------------

def apply_seamless_reverb(stereo, wet=0.22, room=0.72):
    """Apply stereo multi-tap comb+diffuser reverb over 2 full loops and slice 2nd loop
    so the reverb tail wraps across the loop boundary with zero seam discontinuity."""
    n = stereo.shape[0]
    doubled = np.vstack((stereo, stereo))
    wet_l = np.zeros(2 * n, dtype=np.float64)
    wet_r = np.zeros(2 * n, dtype=np.float64)

    # Prime-length delay taps (ms) for lush, metallic-free stereo diffusion
    taps_l = [29, 43, 61, 89, 127, 179, 233]
    taps_r = [31, 47, 67, 97, 137, 191, 251]
    mono = 0.5 * (doubled[:, 0] + doubled[:, 1])

    for i, ms in enumerate(taps_l):
        d = int(ms * SR / 1000)
        g = (room ** (i + 1)) * 0.42 * (1.0 if i % 2 == 0 else -1.0)
        if d < 2 * n:
            wet_l[d:] += mono[:-d] * g
    for i, ms in enumerate(taps_r):
        d = int(ms * SR / 1000)
        g = (room ** (i + 1)) * 0.42 * (1.0 if i % 2 == 0 else -1.0)
        if d < 2 * n:
            wet_r[d:] += mono[:-d] * g

    # Second diffusion stage (warm high-damped tail)
    wet_l = lowpass(wet_l, 4200, order=1)
    wet_r = lowpass(wet_r, 4200, order=1)
    # Cross-feed slight stereo bloom
    bloom_d = int(0.083 * SR)
    w_l2 = wet_l.copy()
    w_r2 = wet_r.copy()
    w_l2[bloom_d:] += wet_r[:-bloom_d] * 0.35 * room
    w_r2[bloom_d:] += wet_l[:-bloom_d] * 0.35 * room

    out_l = doubled[n:, 0] * (1.0 - wet * 0.4) + w_l2[n:] * wet
    out_r = doubled[n:, 1] * (1.0 - wet * 0.4) + w_r2[n:] * wet
    out = np.column_stack((out_l, out_r))
    # Gentle DC removal via very low highpass (on 2 cycles to keep seam clean)
    out2 = np.vstack((out, out))
    out2[:, 0] = highpass(out2[:, 0], 28.0, order=1)
    out2[:, 1] = highpass(out2[:, 1], 28.0, order=1)
    return out2[n:]


def finalize_track(stereo, target_rms=0.14):
    """Soft-limit peaks and scale to consistent RMS before ffmpeg loudnorm."""
    rms = float(np.sqrt(np.mean(stereo ** 2)) + 1e-9)
    stereo = stereo * (target_rms / rms)
    # Gentle soft-clip safety ceiling at 0.88
    stereo = np.tanh(stereo / 0.88) * 0.88
    return stereo


def write_wav(path, stereo):
    import wave
    os.makedirs(os.path.dirname(path), exist_ok=True)
    pcm = np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


# ========================================================================
# 10 DISTINCT TRACK COMPOSITIONS
# ========================================================================

def compose_cosmic_voyage():
    """1. 星空宇宙 / 天文航海 — D Lydian, 84 BPM, 4/4, 12 bars (~34.3s)
    Shimmer pad + harp arpeggios + celesta starlight + deep sub-bass."""
    rng = np.random.default_rng(101)
    bpm = 84.0
    beats_per_bar = 4
    bars = 12
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    # D Lydian progression (Dmaj7 - Emaj7/D - Bm7 - A6 - G#dim/A - Dmaj7 ...)
    chords = [
        [50, 57, 62, 66, 69],  # Dmaj7
        [50, 56, 62, 64, 68],  # E/D (Lydian shimmer!)
        [47, 54, 59, 62, 66],  # Bm7
        [45, 52, 57, 61, 64],  # A
        [43, 50, 55, 59, 62],  # Gmaj7
        [45, 52, 57, 61, 66],  # A6
        [50, 57, 62, 66, 69],  # Dmaj7
        [52, 56, 59, 64, 68],  # Emaj7
        [47, 54, 59, 62, 66],  # Bm7
        [42, 49, 54, 57, 61],  # F#m7
        [43, 50, 55, 59, 66],  # Gmaj7
        [45, 52, 57, 61, 64],  # A
    ]
    melody = [
        (0, 0.0, 74, 2.0), (0, 2.5, 78, 1.5),
        (1, 0.0, 80, 2.5), (1, 3.0, 78, 1.0),
        (2, 0.0, 74, 1.5), (2, 1.5, 73, 1.5), (2, 3.0, 71, 1.0),
        (3, 0.0, 69, 3.0),
        (4, 0.0, 71, 1.5), (4, 1.5, 74, 1.5), (4, 3.0, 78, 1.0),
        (5, 0.0, 76, 2.0), (5, 2.0, 73, 2.0),
        (6, 0.0, 74, 2.5), (6, 2.5, 81, 1.5),
        (7, 0.0, 80, 2.0), (7, 2.0, 76, 2.0),
        (8, 0.0, 78, 1.5), (8, 1.5, 74, 1.5), (8, 3.0, 73, 1.0),
        (9, 0.0, 73, 2.0), (9, 2.0, 69, 2.0),
        (10, 0.0, 71, 1.5), (10, 1.5, 74, 1.5), (10, 3.0, 76, 1.0),
        (11, 0.0, 73, 2.0), (11, 2.5, 69, 1.5),
    ]

    for b, ch in enumerate(chords):
        t0 = b * beats_per_bar * spb
        add_wrap(buf, t0 * SR, shimmer_pad(ch[1:], beats_per_bar * spb * 1.05, vel=0.22))
        add_wrap(buf, t0 * SR, warm_bass(ch[0] - 12, beats_per_bar * spb * 0.95, vel=0.30), pan=0.0)
        # Flowing harp 8th-note arpeggio
        arp = [ch[1], ch[2], ch[3], ch[4], ch[3], ch[2], ch[4], ch[3]]
        for step, note in enumerate(arp):
            st = (b * beats_per_bar + step * 0.5) * spb
            pan = -0.35 + (step / 7.0) * 0.70
            add_wrap(buf, st * SR, karplus_pluck(note, 1.4, rng, brightness=0.52, decay=0.996, vel=0.24), pan=pan)

    for b, beat, m, dur_b in melody:
        st = (b * beats_per_bar + beat) * spb
        add_wrap(buf, st * SR, celesta_bell(m, dur_b * spb * 1.2, vel=0.32), pan=0.18)

    buf = apply_seamless_reverb(buf, wet=0.34, room=0.78)
    return finalize_track(buf)


def compose_forest_breeze():
    """2. 自然生态 / 植物生物 — G Major, 96 BPM, 3/4 gentle folk waltz, 16 bars (30.0s)
    Nylon acoustic guitar fingerpicking + bamboo flute melody + kalimba + upright bass."""
    rng = np.random.default_rng(202)
    bpm = 96.0
    beats_per_bar = 3
    bars = 16
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    chords = [
        (43, [55, 59, 62, 67]),  # G
        (40, [52, 55, 59, 64]),  # Em
        (48, [55, 60, 64, 67]),  # C
        (50, [54, 57, 62, 66]),  # D
        (43, [55, 59, 62, 67]),  # G
        (47, [54, 59, 62, 66]),  # Bm
        (48, [55, 60, 64, 67]),  # C
        (45, [52, 57, 60, 64]),  # Am
        (43, [55, 59, 62, 67]),  # G
        (40, [52, 55, 59, 64]),  # Em
        (48, [55, 60, 64, 67]),  # C
        (50, [54, 57, 62, 66]),  # D
        (40, [52, 55, 59, 64]),  # Em
        (48, [55, 60, 64, 67]),  # C
        (45, [52, 57, 60, 64]),  # Am
        (50, [54, 57, 62, 66]),  # D7
    ]
    flute_mel = [
        (0, 0.0, 71, 1.5), (0, 1.5, 74, 1.5),
        (1, 0.0, 76, 2.0), (1, 2.0, 74, 1.0),
        (2, 0.0, 72, 1.5), (2, 1.5, 71, 1.5),
        (3, 0.0, 69, 2.5),
        (4, 0.0, 71, 1.0), (4, 1.0, 74, 1.0), (4, 2.0, 79, 1.0),
        (5, 0.0, 78, 2.0), (5, 2.0, 74, 1.0),
        (6, 0.0, 76, 1.5), (6, 1.5, 72, 1.5),
        (7, 0.0, 72, 2.0), (7, 2.0, 71, 1.0),
        (8, 0.0, 74, 1.5), (8, 1.5, 71, 1.5),
        (9, 0.0, 76, 1.5), (9, 1.5, 79, 1.5),
        (10, 0.0, 76, 1.5), (10, 1.5, 72, 1.5),
        (11, 0.0, 74, 2.5),
        (12, 0.0, 79, 1.5), (12, 1.5, 76, 1.5),
        (13, 0.0, 72, 1.5), (13, 1.5, 74, 1.5),
        (14, 0.0, 72, 1.5), (14, 1.5, 71, 1.5),
        (15, 0.0, 69, 2.5),
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        # Upright plucked bass on beat 1
        add_wrap(buf, t0 * SR, karplus_pluck(bass_m, 1.5, rng, brightness=0.25, decay=0.995, vel=0.36), pan=-0.1)
        # Acoustic guitar fingerpicking pattern in 3/4 (6 eighth notes)
        pat = [ch[0], ch[1], ch[2], ch[3], ch[2], ch[1]]
        for step, m in enumerate(pat):
            st = (b * beats_per_bar + step * 0.5) * spb
            add_wrap(buf, st * SR, karplus_pluck(m, 1.1, rng, brightness=0.45, decay=0.994, pluck_pos=0.28, vel=0.24), pan=-0.38)
        # Soft kalimba sparkle on beat 2 & 3
        add_wrap(buf, (t0 + spb) * SR, marimba_note(ch[3] + 12, 0.5, vel=0.14), pan=0.42)
        if b % 2 == 1:
            add_wrap(buf, (t0 + 2 * spb) * SR, marimba_note(ch[2] + 12, 0.5, vel=0.12), pan=0.46)
        # Gentle shaker on beat 2 & 3
        add_wrap(buf, (t0 + spb) * SR, perc_shaker(rng, vel=0.06), pan=0.25)
        add_wrap(buf, (t0 + 2 * spb) * SR, perc_shaker(rng, vel=0.045), pan=0.25)

    for b, beat, m, dur_b in flute_mel:
        st = (b * beats_per_bar + beat) * spb
        add_wrap(buf, st * SR, flute_note(m, dur_b * spb * 0.96, rng, vel=0.30), pan=0.12)

    buf = apply_seamless_reverb(buf, wet=0.24, room=0.68)
    return finalize_track(buf)


def compose_harbor_waltz():
    """3. 海洋港湾 / 水文流体 — F Major, 104 BPM, 3/4 maritime waltz, 16 bars (~27.7s)
    Warm accordion sway + bright steelpan melody + plucked mandolin + ocean brush."""
    rng = np.random.default_rng(303)
    bpm = 104.0
    beats_per_bar = 3
    bars = 16
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    chords = [
        (41, [53, 57, 60]),  # F
        (48, [55, 60, 64]),  # C
        (46, [53, 58, 62]),  # Bb
        (48, [55, 58, 64]),  # C7
        (41, [53, 57, 60]),  # F
        (45, [52, 57, 60]),  # Am
        (46, [53, 58, 62]),  # Bb
        (48, [55, 60, 64]),  # C
        (50, [53, 57, 62]),  # Dm
        (45, [52, 57, 60]),  # Am
        (46, [53, 58, 62]),  # Bb
        (41, [53, 57, 60]),  # F
        (43, [53, 55, 58]),  # Gm7
        (48, [55, 58, 64]),  # C7
        (41, [53, 57, 60]),  # F
        (48, [55, 60, 64]),  # C
    ]
    pan_mel = [
        (0, 0.0, 69, 1.0), (0, 1.0, 72, 1.0), (0, 2.0, 77, 1.0),
        (1, 0.0, 76, 1.5), (1, 1.5, 72, 1.5),
        (2, 0.0, 74, 1.0), (2, 1.0, 72, 1.0), (2, 2.0, 70, 1.0),
        (3, 0.0, 67, 2.0), (3, 2.0, 72, 1.0),
        (4, 0.0, 69, 1.0), (4, 1.0, 72, 1.0), (4, 2.0, 77, 1.0),
        (5, 0.0, 81, 1.5), (5, 1.5, 79, 1.5),
        (6, 0.0, 77, 1.0), (6, 1.0, 74, 1.0), (6, 2.0, 70, 1.0),
        (7, 0.0, 72, 2.5),
        (8, 0.0, 74, 1.0), (8, 1.0, 77, 1.0), (8, 2.0, 81, 1.0),
        (9, 0.0, 79, 1.5), (9, 1.5, 76, 1.5),
        (10, 0.0, 74, 1.0), (10, 1.0, 72, 1.0), (10, 2.0, 70, 1.0),
        (11, 0.0, 69, 2.0), (11, 2.0, 72, 1.0),
        (12, 0.0, 70, 1.0), (12, 1.0, 74, 1.0), (12, 2.0, 77, 1.0),
        (13, 0.0, 76, 1.5), (13, 1.5, 72, 1.5),
        (14, 0.0, 69, 2.0), (14, 2.0, 72, 1.0),
        (15, 0.0, 74, 1.5), (15, 1.5, 72, 1.5),
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        # Waltz oom-pah-pah: bass on 1, accordion chords on 2 & 3
        add_wrap(buf, t0 * SR, warm_bass(bass_m, spb * 1.1, vel=0.34), pan=0.0)
        add_wrap(buf, (t0 + spb) * SR, accordion_chord(ch, spb * 0.85, vel=0.26), pan=-0.35)
        add_wrap(buf, (t0 + 2 * spb) * SR, accordion_chord(ch, spb * 0.80, vel=0.22), pan=-0.35)
        # Mandolin offbeat sparkle
        for step in (0.5, 1.5, 2.5):
            note = ch[int(step) % len(ch)] + 12
            add_wrap(buf, (t0 + step * spb) * SR, karplus_pluck(note, 0.45, rng, brightness=0.72, decay=0.988, vel=0.14), pan=0.40)
        # Soft maritime brush
        add_wrap(buf, t0 * SR, perc_hand_drum(vel=0.12, pitch=95.0), pan=-0.1)
        add_wrap(buf, (t0 + spb) * SR, perc_brush(rng, vel=0.08), pan=0.2)
        add_wrap(buf, (t0 + 2 * spb) * SR, perc_brush(rng, vel=0.06), pan=0.2)

    for b, beat, m, dur_b in pan_mel:
        st = (b * beats_per_bar + beat) * spb
        add_wrap(buf, st * SR, steelpan_note(m, dur_b * spb * 1.1, vel=0.28), pan=0.15)

    buf = apply_seamless_reverb(buf, wet=0.22, room=0.65)
    return finalize_track(buf)


def compose_ancient_pavilion():
    """4. 古代文明 / 历史建筑 — D Pentatonic/Dorian, 88 BPM, 4/4, 12 bars (~32.7s)
    Plucked zither/guzheng + bamboo xiao flute + soft frame drum & woodblock."""
    rng = np.random.default_rng(404)
    bpm = 88.0
    beats_per_bar = 4
    bars = 12
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    # D pentatonic: D(62) E(64) G(67) A(69) B(71) / Dorian F(65) C(72)
    chords = [
        (38, [50, 57, 62, 69]),  # D5
        (43, [55, 62, 67, 71]),  # G5
        (45, [52, 57, 64, 69]),  # A5
        (38, [50, 57, 62, 69]),  # D5
        (41, [53, 57, 60, 65]),  # F
        (43, [55, 59, 62, 67]),  # G
        (45, [52, 57, 64, 69]),  # A5
        (45, [52, 57, 64, 69]),  # A5
        (38, [50, 57, 62, 69]),  # D5
        (48, [55, 60, 64, 67]),  # C
        (43, [55, 62, 67, 71]),  # G
        (45, [52, 57, 62, 69]),  # Asus4
    ]
    xiao_mel = [
        (0, 0.0, 74, 2.0), (0, 2.0, 76, 1.0), (0, 3.0, 74, 1.0),
        (1, 0.0, 71, 2.0), (1, 2.0, 69, 2.0),
        (2, 0.0, 69, 1.5), (2, 1.5, 71, 1.0), (2, 2.5, 74, 1.5),
        (3, 0.0, 74, 3.5),
        (4, 0.0, 77, 1.5), (4, 1.5, 76, 1.0), (4, 2.5, 74, 1.5),
        (5, 0.0, 71, 2.0), (5, 2.0, 74, 2.0),
        (6, 0.0, 76, 2.0), (6, 2.0, 74, 1.0), (6, 3.0, 71, 1.0),
        (7, 0.0, 69, 3.0),
        (8, 0.0, 74, 1.5), (8, 1.5, 76, 1.0), (8, 2.5, 79, 1.5),
        (9, 0.0, 76, 2.0), (9, 2.0, 72, 2.0),
        (10, 0.0, 74, 1.5), (10, 1.5, 71, 1.5), (10, 3.0, 69, 1.0),
        (11, 0.0, 69, 2.0), (11, 2.0, 71, 1.5),
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        add_wrap(buf, t0 * SR, karplus_pluck(bass_m, 2.5, rng, brightness=0.30, decay=0.996, vel=0.34), pan=0.0)
        # Guzheng flowing pentatonic roll on beat 1 + gentle plucks
        for idx, m in enumerate(ch):
            add_wrap(buf, (t0 + idx * 0.045) * SR, karplus_pluck(m, 1.8, rng, brightness=0.68, decay=0.995, pluck_pos=0.18, vel=0.22), pan=-0.3 + idx * 0.2)
        for step, ni in [(1.5, 2), (2.0, 3), (2.5, 1), (3.0, 3), (3.5, 2)]:
            add_wrap(buf, (t0 + step * spb) * SR, karplus_pluck(ch[ni], 1.1, rng, brightness=0.62, decay=0.994, pluck_pos=0.20, vel=0.18), pan=-0.25 + (ni / 3.0) * 0.5)
        # Traditional frame drum + woodblock pulse
        add_wrap(buf, t0 * SR, perc_hand_drum(vel=0.22, pitch=85.0), pan=-0.15)
        add_wrap(buf, (t0 + 2.0 * spb) * SR, perc_hand_drum(vel=0.15, pitch=118.0), pan=-0.15)
        add_wrap(buf, (t0 + 1.0 * spb) * SR, perc_woodblock(vel=0.10, pitch=740.0), pan=0.35)
        add_wrap(buf, (t0 + 3.0 * spb) * SR, perc_woodblock(vel=0.12, pitch=920.0), pan=0.35)

    for b, beat, m, dur_b in xiao_mel:
        st = (b * beats_per_bar + beat) * spb
        add_wrap(buf, st * SR, flute_note(m, dur_b * spb * 0.98, rng, vel=0.32), pan=0.10)

    buf = apply_seamless_reverb(buf, wet=0.28, room=0.74)
    return finalize_track(buf)


def compose_craft_workshop():
    """5. 温暖工坊 / 机械物理 — C Major, 108 BPM, 4/4 bouncy mechanical groove, 16 bars (~35.6s)
    Wooden marimba lead + xylophone/kalimba syncopation + upright bass + clockwork woodblock."""
    rng = np.random.default_rng(505)
    bpm = 108.0
    beats_per_bar = 4
    bars = 16
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    chords = [
        (48, [60, 64, 67]),  # C
        (43, [59, 62, 67]),  # G
        (45, [57, 60, 64]),  # Am
        (41, [57, 60, 65]),  # F
        (48, [60, 64, 67]),  # C
        (41, [57, 60, 65]),  # F
        (50, [57, 62, 65]),  # Dm
        (43, [59, 62, 67]),  # G
    ] * 2

    # Crisp bouncy marimba motif (repeats with bright variation in bars 8-15)
    motif_a = [
        (0, 0.0, 72, 0.5), (0, 0.5, 76, 0.5), (0, 1.0, 79, 0.5), (0, 2.0, 76, 0.5), (0, 2.5, 74, 0.5), (0, 3.0, 72, 1.0),
        (1, 0.0, 71, 0.5), (1, 0.5, 74, 0.5), (1, 1.0, 79, 1.0), (1, 2.5, 74, 0.5), (1, 3.0, 71, 1.0),
        (2, 0.0, 69, 0.5), (2, 0.5, 72, 0.5), (2, 1.0, 76, 0.5), (2, 2.0, 79, 0.5), (2, 2.5, 76, 0.5), (2, 3.0, 72, 1.0),
        (3, 0.0, 74, 0.5), (3, 0.5, 72, 0.5), (3, 1.0, 69, 1.0), (3, 2.0, 72, 1.0), (3, 3.0, 74, 1.0),
        (4, 0.0, 76, 0.5), (4, 0.5, 79, 0.5), (4, 1.0, 84, 0.5), (4, 2.0, 79, 0.5), (4, 2.5, 76, 0.5), (4, 3.0, 72, 1.0),
        (5, 0.0, 77, 0.5), (5, 0.5, 76, 0.5), (5, 1.0, 74, 0.5), (5, 1.5, 72, 0.5), (5, 2.0, 69, 1.5),
        (6, 0.0, 74, 0.5), (6, 0.5, 77, 0.5), (6, 1.0, 81, 0.5), (6, 2.0, 77, 0.5), (6, 2.5, 74, 0.5), (6, 3.0, 72, 1.0),
        (7, 0.0, 71, 1.0), (7, 1.0, 74, 1.0), (7, 2.0, 79, 1.5),
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        # Bouncy walking bass on beats 1 and 3
        add_wrap(buf, t0 * SR, warm_bass(bass_m - 12, spb * 0.9, vel=0.34), pan=0.0)
        add_wrap(buf, (t0 + 2.0 * spb) * SR, warm_bass(bass_m - 5, spb * 0.9, vel=0.28), pan=0.0)
        # Marimba chord comping on offbeats
        for beat in (0.5, 1.5, 2.5, 3.5):
            note = ch[int(beat * 2) % 3]
            add_wrap(buf, (t0 + beat * spb) * SR, marimba_note(note, 0.35, vel=0.18), pan=-0.32)
        # Clockwork workshop percussion
        add_wrap(buf, t0 * SR, perc_kick(vel=0.24), pan=0.0)
        add_wrap(buf, (t0 + 2.0 * spb) * SR, perc_kick(vel=0.20), pan=0.0)
        add_wrap(buf, (t0 + 1.0 * spb) * SR, perc_woodblock(vel=0.14, pitch=1040.0), pan=0.30)
        add_wrap(buf, (t0 + 3.0 * spb) * SR, perc_woodblock(vel=0.14, pitch=840.0), pan=-0.30)
        for s in range(8):
            add_wrap(buf, (t0 + s * 0.5 * spb) * SR, perc_shaker(rng, vel=0.05 if s % 2 == 0 else 0.08), pan=0.22)

    for rep in (0, 8):
        for b, beat, m, dur_b in motif_a:
            st = ((b + rep) * beats_per_bar + beat) * spb
            add_wrap(buf, st * SR, marimba_note(m, dur_b * spb * 0.95, vel=0.34), pan=0.12)
            if rep == 8 and beat in (0.0, 2.0):
                # Bright celesta doubling on second pass for joyful lift
                add_wrap(buf, st * SR, celesta_bell(m + 12, dur_b * spb * 0.8, vel=0.12), pan=-0.22)

    buf = apply_seamless_reverb(buf, wet=0.18, room=0.58)
    return finalize_track(buf)


def compose_silicon_pulse():
    """6. 清透科技 / 芯片 AI — A Minor / C Major modern modal, 102 BPM, 4/4, 16 bars (~37.6s)
    Warm Rhodes electric piano + minimalist synth pluck arpeggio + clean sub-bass + soft electronic ticks."""
    rng = np.random.default_rng(606)
    bpm = 102.0
    beats_per_bar = 4
    bars = 16
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    chords = [
        (45, [57, 60, 64, 67]),  # Am7
        (41, [53, 57, 60, 64]),  # Fmaj7
        (48, [55, 60, 64, 67]),  # C
        (43, [55, 59, 62, 67]),  # G
        (45, [57, 60, 64, 69]),  # Am
        (50, [57, 60, 62, 65]),  # Dm7
        (41, [53, 57, 60, 64]),  # Fmaj7
        (43, [55, 59, 62, 64]),  # G6
    ] * 2

    lead = [
        (0, 0.0, 76, 1.5), (0, 1.5, 79, 1.0), (0, 2.5, 76, 1.5),
        (1, 0.0, 72, 1.5), (1, 1.5, 76, 1.5), (1, 3.0, 74, 1.0),
        (2, 0.0, 72, 2.0), (2, 2.0, 79, 1.5),
        (3, 0.0, 74, 2.5), (3, 3.0, 71, 1.0),
        (4, 0.0, 76, 1.0), (4, 1.0, 79, 1.0), (4, 2.0, 81, 1.5),
        (5, 0.0, 77, 1.5), (5, 1.5, 76, 1.0), (5, 2.5, 74, 1.5),
        (6, 0.0, 72, 1.5), (6, 1.5, 76, 1.5), (6, 3.0, 79, 1.0),
        (7, 0.0, 74, 3.0),
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        # Rhodes warm chord on beat 1 and syncopated 2.5
        for m in ch:
            add_wrap(buf, t0 * SR, rhodes_ep(m, spb * 2.2, vel=0.14), pan=-0.22)
            add_wrap(buf, (t0 + 2.5 * spb) * SR, rhodes_ep(m, spb * 1.4, vel=0.11), pan=-0.18)
        # Clean pulsing sub-bass
        for step in (0.0, 1.5, 2.0, 3.0):
            add_wrap(buf, (t0 + step * spb) * SR, warm_bass(bass_m - 12, spb * 0.75, vel=0.28), pan=0.0)
        # Minimalist crystalline 8th-note synth pluck arpeggio
        for step in range(8):
            m = ch[step % 4] + 12
            pan = 0.25 if step % 2 == 0 else -0.25
            add_wrap(buf, (t0 + step * 0.5 * spb) * SR, synth_pluck(m, 0.28, vel=0.15 if step % 2 == 0 else 0.11), pan=pan)
        # Crisp electronic pulse
        add_wrap(buf, t0 * SR, perc_kick(vel=0.22), pan=0.0)
        add_wrap(buf, (t0 + 2.0 * spb) * SR, perc_kick(vel=0.18), pan=0.0)
        add_wrap(buf, (t0 + 1.0 * spb) * SR, perc_rim(vel=0.12), pan=0.25)
        add_wrap(buf, (t0 + 3.0 * spb) * SR, perc_rim(vel=0.12), pan=-0.25)
        for s in (0.5, 1.5, 2.5, 3.5):
            add_wrap(buf, (t0 + s * spb) * SR, perc_shaker(rng, vel=0.055, dur=0.035), pan=0.35)

    for rep in (0, 8):
        for b, beat, m, dur_b in lead:
            st = ((b + rep) * beats_per_bar + beat) * spb
            voice = rhodes_ep(m, dur_b * spb * 1.1, vel=0.28) if rep == 0 else vibraphone_note(m, dur_b * spb * 1.1, vel=0.26)
            add_wrap(buf, st * SR, voice, pan=0.16)

    buf = apply_seamless_reverb(buf, wet=0.24, room=0.66)
    return finalize_track(buf)


def compose_puzzle_pizzicato():
    """7. 趣味解谜 / 数学思维 — Eb Major, 112 BPM, 4/4 jaunty detective bounce, 16 bars (~34.3s)
    Pizzicato strings + sparkling glockenspiel + playful staccato bass + light rim groove."""
    rng = np.random.default_rng(707)
    bpm = 112.0
    beats_per_bar = 4
    bars = 16
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    # Eb(63) F(65) G(67) Ab(68) Bb(70) C(72) D(74)
    chords = [
        (39, [55, 58, 63]),  # Eb
        (48, [55, 60, 63]),  # Cm
        (44, [56, 60, 63]),  # Ab
        (46, [58, 62, 65]),  # Bb
        (39, [55, 58, 63]),  # Eb
        (43, [55, 58, 62]),  # Gm
        (41, [56, 60, 65]),  # Fm
        (46, [56, 58, 62]),  # Bb7
    ] * 2

    pizz_mel = [
        (0, 0.0, 75, 0.5), (0, 0.5, 74, 0.5), (0, 1.0, 75, 0.5), (0, 2.0, 70, 0.5), (0, 3.0, 67, 0.5),
        (1, 0.0, 72, 0.5), (1, 0.5, 70, 0.5), (1, 1.0, 72, 0.5), (1, 2.0, 75, 1.0),
        (2, 0.0, 77, 0.5), (2, 0.5, 75, 0.5), (2, 1.0, 72, 0.5), (2, 2.0, 68, 0.5), (2, 3.0, 72, 0.5),
        (3, 0.0, 74, 0.5), (3, 1.0, 70, 0.5), (3, 2.0, 74, 1.0),
        (4, 0.0, 75, 0.5), (4, 0.5, 79, 0.5), (4, 1.0, 82, 0.5), (4, 2.0, 79, 0.5), (4, 3.0, 75, 0.5),
        (5, 0.0, 74, 0.5), (5, 0.5, 75, 0.5), (5, 1.0, 74, 0.5), (5, 2.0, 70, 1.0),
        (6, 0.0, 72, 0.5), (6, 0.5, 74, 0.5), (6, 1.0, 75, 0.5), (6, 2.0, 77, 0.5), (6, 3.0, 75, 0.5),
        (7, 0.0, 74, 1.0), (7, 1.5, 70, 0.5), (7, 2.5, 74, 1.0),
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        # Tiptoe staccato bass on 1, 2, 3, 4
        walk = [bass_m, bass_m + 7, bass_m + 3, bass_m + 5]
        for beat, bm in enumerate(walk):
            add_wrap(buf, (t0 + beat * spb) * SR, karplus_pluck(bm, 0.35, rng, brightness=0.30, decay=0.985, vel=0.34), pan=-0.12)
        # Bouncy pizzicato chords on offbeats
        for beat in (0.5, 1.5, 2.5, 3.5):
            for idx, m in enumerate(ch):
                add_wrap(buf, (t0 + beat * spb) * SR, karplus_pluck(m, 0.24, rng, brightness=0.55, decay=0.982, vel=0.14), pan=-0.35 + idx * 0.22)
        # Playful rim + brush groove
        add_wrap(buf, (t0 + 1.0 * spb) * SR, perc_rim(vel=0.14), pan=0.28)
        add_wrap(buf, (t0 + 3.0 * spb) * SR, perc_rim(vel=0.14), pan=0.28)
        add_wrap(buf, t0 * SR, perc_brush(rng, vel=0.07), pan=-0.2)
        add_wrap(buf, (t0 + 2.0 * spb) * SR, perc_brush(rng, vel=0.07), pan=-0.2)

    for rep in (0, 8):
        for b, beat, m, dur_b in pizz_mel:
            st = ((b + rep) * beats_per_bar + beat) * spb
            add_wrap(buf, st * SR, celesta_bell(m, dur_b * spb * 1.1, vel=0.26), pan=0.20)
            if rep == 8:
                add_wrap(buf, st * SR, karplus_pluck(m - 12, 0.30, rng, brightness=0.65, decay=0.985, vel=0.20), pan=-0.20)

    buf = apply_seamless_reverb(buf, wet=0.19, room=0.58)
    return finalize_track(buf)


def compose_crystal_alchemy():
    """8. 奇幻化学 / 微观探索 — E Lydian/Major, 92 BPM, 4/4, 12 bars (~31.3s)
    Glass harmonica chords + bubbly resonant FM droplet arps + vibraphone + glassy bass."""
    rng = np.random.default_rng(808)
    bpm = 92.0
    beats_per_bar = 4
    bars = 12
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    # E(64) F#(66) G#(68) A#(70)/A(69) B(71) C#(73) D#(75)
    chords = [
        (40, [56, 59, 64, 68]),  # Emaj7
        (42, [58, 61, 66, 70]),  # F# (Lydian sparkle)
        (49, [56, 61, 64, 68]),  # C#m7
        (47, [54, 59, 63, 66]),  # B
        (45, [57, 61, 64, 68]),  # Amaj7
        (44, [56, 59, 63, 66]),  # G#m7
        (42, [54, 57, 61, 64]),  # F#m7
        (47, [54, 59, 63, 66]),  # B
        (40, [56, 59, 64, 68]),  # Emaj7
        (49, [56, 61, 64, 68]),  # C#m7
        (45, [57, 61, 64, 68]),  # Amaj7
        (47, [54, 59, 63, 68]),  # B6
    ]
    vibe_mel = [
        (0, 0.0, 76, 1.5), (0, 1.5, 79 + 1, 1.0), (0, 2.5, 83, 1.5),
        (1, 0.0, 82, 2.0), (1, 2.0, 78, 2.0),
        (2, 0.0, 80, 1.5), (2, 1.5, 76, 1.5), (2, 3.0, 73, 1.0),
        (3, 0.0, 75, 2.5),
        (4, 0.0, 76, 1.5), (4, 1.5, 73, 1.5), (4, 3.0, 76, 1.0),
        (5, 0.0, 75, 2.0), (5, 2.0, 71, 2.0),
        (6, 0.0, 73, 1.5), (6, 1.5, 76, 1.5), (6, 3.0, 78, 1.0),
        (7, 0.0, 75, 3.0),
        (8, 0.0, 76, 1.0), (8, 1.0, 80, 1.0), (8, 2.0, 83, 2.0),
        (9, 0.0, 80, 1.5), (9, 1.5, 76, 1.5), (9, 3.0, 73, 1.0),
        (10, 0.0, 76, 2.0), (10, 2.0, 73, 2.0),
        (11, 0.0, 75, 2.0), (11, 2.0, 71, 2.0),
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        add_wrap(buf, t0 * SR, warm_bass(bass_m, beats_per_bar * spb * 0.92, vel=0.28), pan=0.0)
        # Shimmering glass harmonica sustained triad
        for idx, m in enumerate(ch[:3]):
            add_wrap(buf, (t0 + idx * 0.06) * SR, glass_harmonica(m + 12, beats_per_bar * spb * 0.95, vel=0.11), pan=-0.35 + idx * 0.35)
        # Bubbly microscopic droplet arpeggio (16th-note triplets / syncopated pings)
        drops = [(0.0, 0), (0.75, 2), (1.5, 1), (2.25, 3), (3.0, 2), (3.5, 3)]
        for beat, ni in drops:
            pan = rng.uniform(-0.55, 0.55)
            add_wrap(buf, (t0 + beat * spb) * SR, celesta_bell(ch[ni] + 12, 0.42, vel=0.14), pan=pan)
        # Subtle lab pulse
        add_wrap(buf, t0 * SR, perc_kick(vel=0.15), pan=0.0)
        add_wrap(buf, (t0 + 2.0 * spb) * SR, perc_woodblock(vel=0.07, pitch=1280.0), pan=0.25)

    for b, beat, m, dur_b in vibe_mel:
        st = (b * beats_per_bar + beat) * spb
        add_wrap(buf, st * SR, vibraphone_note(m, dur_b * spb * 1.1, vel=0.30), pan=0.10)

    buf = apply_seamless_reverb(buf, wet=0.30, room=0.74)
    return finalize_track(buf)


def compose_kinetic_sprint():
    """9. 活力探索 / 运动力学 — A Major, 118 BPM, 4/4 upbeat pop-jazz groove, 16 bars (~32.5s)
    Strummed rhythm guitar + cheerful vibraphone lead + bouncy walking bass + lively light kit."""
    rng = np.random.default_rng(909)
    bpm = 118.0
    beats_per_bar = 4
    bars = 16
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    chords = [
        (45, [57, 61, 64, 69]),  # A
        (40, [56, 59, 64, 68]),  # E
        (42, [54, 57, 61, 66]),  # F#m
        (50, [54, 57, 62, 66]),  # D
        (45, [57, 61, 64, 69]),  # A
        (50, [54, 57, 62, 66]),  # D
        (47, [54, 59, 62, 66]),  # Bm
        (40, [56, 59, 62, 64]),  # E7
    ] * 2

    mel = [
        (0, 0.0, 73, 0.5), (0, 0.5, 76, 0.5), (0, 1.0, 81, 1.0), (0, 2.5, 76, 0.5), (0, 3.0, 73, 1.0),
        (1, 0.0, 76, 0.5), (1, 0.5, 80, 0.5), (1, 1.0, 83, 1.0), (1, 2.5, 80, 0.5), (1, 3.0, 76, 1.0),
        (2, 0.0, 78, 0.5), (2, 0.5, 81, 0.5), (2, 1.0, 76, 1.0), (2, 2.0, 73, 1.0), (2, 3.0, 76, 1.0),
        (3, 0.0, 74, 1.0), (3, 1.0, 78, 1.0), (3, 2.0, 81, 1.5),
        (4, 0.0, 85, 0.5), (4, 0.5, 83, 0.5), (4, 1.0, 81, 0.5), (4, 1.5, 76, 0.5), (4, 2.0, 73, 1.5),
        (5, 0.0, 74, 0.5), (5, 0.5, 78, 0.5), (5, 1.0, 81, 1.0), (5, 2.5, 78, 0.5), (5, 3.0, 74, 1.0),
        (6, 0.0, 74, 0.5), (6, 0.5, 76, 0.5), (6, 1.0, 78, 1.0), (6, 2.0, 74, 1.0), (6, 3.0, 71, 1.0),
        (7, 0.0, 76, 1.0), (7, 1.5, 80, 1.0), (7, 2.5, 76, 1.5),
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        # Energetic bass groove
        for beat, off in [(0.0, 0), (1.5, 7), (2.0, 0), (3.0, 5)]:
            add_wrap(buf, (t0 + beat * spb) * SR, warm_bass(bass_m - 12 + off, spb * 0.65, vel=0.34), pan=0.0)
        # Funky strummed guitar hits on 1, 1.75, 2.5, 3.5
        for beat in (0.0, 1.5, 2.5, 3.5):
            for idx, m in enumerate(ch):
                add_wrap(buf, (t0 + beat * spb + idx * 0.012) * SR, karplus_pluck(m, 0.36, rng, brightness=0.68, decay=0.986, vel=0.12), pan=-0.34)
        # Lively light drum kit
        add_wrap(buf, t0 * SR, perc_kick(vel=0.28), pan=0.0)
        add_wrap(buf, (t0 + 2.5 * spb) * SR, perc_kick(vel=0.22), pan=0.0)
        add_wrap(buf, (t0 + 1.0 * spb) * SR, perc_brush(rng, vel=0.14), pan=0.18)
        add_wrap(buf, (t0 + 3.0 * spb) * SR, perc_brush(rng, vel=0.14), pan=0.18)
        for s in range(8):
            add_wrap(buf, (t0 + s * 0.5 * spb) * SR, perc_shaker(rng, vel=0.065 if s % 2 == 1 else 0.04, dur=0.032), pan=0.30)

    for rep in (0, 8):
        for b, beat, m, dur_b in mel:
            st = ((b + rep) * beats_per_bar + beat) * spb
            add_wrap(buf, st * SR, vibraphone_note(m, dur_b * spb * 0.95, vel=0.30), pan=0.18)
            if rep == 8 and beat in (0.0, 1.0):
                add_wrap(buf, st * SR, synth_pluck(m, 0.25, vel=0.15), pan=-0.18)

    buf = apply_seamless_reverb(buf, wet=0.18, room=0.56)
    return finalize_track(buf)


def compose_quiet_studio():
    """10. 轻柔律动 / 音乐与节拍工坊 — Bb Major, 86 BPM, 4/4 sparse warm felt-piano ambience, 12 bars (~33.5s)
    Gentle felt piano + soft muted harp harmonics + airy pad — leaves acoustic space for music-making courses."""
    rng = np.random.default_rng(1010)
    bpm = 86.0
    beats_per_bar = 4
    bars = 12
    spb = 60.0 / bpm
    n = int(round(bars * beats_per_bar * spb * SR))
    buf = np.zeros((n, 2), dtype=np.float64)

    chords = [
        (46, [58, 62, 65, 69]),  # Bbmaj7
        (43, [55, 58, 62, 65]),  # Gm7
        (48, [55, 60, 63, 67]),  # Cm7
        (41, [53, 57, 60, 65]),  # F
        (46, [58, 62, 65, 69]),  # Bbmaj7
        (50, [57, 62, 65, 69]),  # Dm7
        (51, [55, 58, 63, 67]),  # Ebmaj7
        (41, [53, 57, 60, 63]),  # F7
        (43, [55, 58, 62, 65]),  # Gm7
        (51, [55, 58, 63, 67]),  # Ebmaj7
        (48, [55, 60, 63, 67]),  # Cm7
        (41, [53, 57, 60, 65]),  # F
    ]

    for b, (bass_m, ch) in enumerate(chords):
        t0 = b * beats_per_bar * spb
        add_wrap(buf, t0 * SR, shimmer_pad(ch[:3], beats_per_bar * spb * 1.02, vel=0.14))
        # Gentle felt piano voicings
        for idx, m in enumerate(ch):
            add_wrap(buf, (t0 + idx * 0.05) * SR, felt_piano(m, beats_per_bar * spb * 0.9, vel=0.22), pan=-0.22 + idx * 0.15)
        add_wrap(buf, t0 * SR, felt_piano(bass_m, beats_per_bar * spb * 0.9, vel=0.26), pan=-0.10)
        # Sparse delicate harp chime on beat 3
        add_wrap(buf, (t0 + 2.5 * spb) * SR, karplus_pluck(ch[3] + 12, 1.8, rng, brightness=0.35, decay=0.996, vel=0.18), pan=0.30)

    buf = apply_seamless_reverb(buf, wet=0.32, room=0.72)
    return finalize_track(buf)


TRACKS = {
    "cosmic-voyage": compose_cosmic_voyage,
    "forest-breeze": compose_forest_breeze,
    "harbor-waltz": compose_harbor_waltz,
    "ancient-pavilion": compose_ancient_pavilion,
    "craft-workshop": compose_craft_workshop,
    "silicon-pulse": compose_silicon_pulse,
    "puzzle-pizzicato": compose_puzzle_pizzicato,
    "crystal-alchemy": compose_crystal_alchemy,
    "kinetic-sprint": compose_kinetic_sprint,
    "quiet-studio": compose_quiet_studio,
}


def main():
    ap = argparse.ArgumentParser(description="Generate KidsLab diversified BGM WAV library.")
    ap.add_argument("--out-dir", required=True, help="Output directory for WAV files")
    ap.add_argument("--only", nargs="*", help="Optional subset of track IDs to render")
    args = ap.parse_args()

    selected = args.only if args.only else list(TRACKS.keys())
    os.makedirs(args.out_dir, exist_ok=True)
    report = []

    for tid in selected:
        if tid not in TRACKS:
            print(f"Unknown track: {tid}", file=sys.stderr)
            sys.exit(1)
        stereo = TRACKS[tid]()
        wav_path = os.path.join(args.out_dir, f"{tid}.wav")
        write_wav(wav_path, stereo)
        seam_diff = float(np.max(np.abs(stereo[-1] - stereo[0])))
        peak = float(np.max(np.abs(stereo)))
        rms_db = 20.0 * math.log10(float(np.sqrt(np.mean(stereo ** 2))) + 1e-9)
        dur = stereo.shape[0] / SR
        info = {
            "id": tid,
            "durationSec": round(dur, 2),
            "peak": round(peak, 4),
            "rmsDb": round(rms_db, 2),
            "seamDiff": round(seam_diff, 5),
        }
        report.append(info)
        print(f"rendered {tid:18s} {dur:5.2f}s  rms={rms_db:6.2f} dBFS  peak={peak:.3f}  seam={seam_diff:.5f}")

    with open(os.path.join(args.out_dir, "render-report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)


if __name__ == "__main__":
    main()
