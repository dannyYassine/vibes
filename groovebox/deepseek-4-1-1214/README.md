# AURELIA GX-4

A four-unit, hardware-style groovebox built with TypeScript, Vite and the Web Audio API. Every drum, sub, chord and lead is synthesised live in the browser — no samples and no audio libraries.

![units: drums, bass, pads, lead](https://img.shields.io/badge/units-4-ff7a45) ![steps: 16](https://img.shields.io/badge/steps-16-4cd7e8) ![patches: 3](https://img.shields.io/badge/patches-3-d58bff)

## Run it

```bash
npm install
npm run dev      # http://localhost:5175
npm run build    # type-check + production bundle
npm test         # patch validation + music helper tests
```

The instrument opens with **NIGHT BLOOM** already loaded. Press **PLAY** (or <kbd>Space</kbd>) and it starts making music.

## The instrument

| Unit | Voice | Controls |
| --- | --- | --- |
| **DRUMS** | 4-voice kit: kick, snare, closed/open hat, perc | tune, decay, snare, grit |
| **BASS** | saw + square + sub through a resonant low-pass with drive | cutoff, resonance, decay, drive |
| **PADS** | detuned stereo saw/triangle chords with reverb send | cutoff, attack, release, space |
| **LEAD** | saw + square + triangle pluck into a tempo-synced delay | cutoff, resonance, decay, delay |

All four units lock to one shared 16-step transport with global tempo, play/stop and per-unit mute. Each unit has its own 16-step pattern, level fader, mute, and audition button.

### Playing

- **Space** — play / stop
- **1 / 2 / 3** — switch patch (works during playback)
- **Q / W / E / R** — mute drums / bass / pads / lead
- **Click a step** — toggle it on or off
- **Drag a knob** or **scroll** over it — edit the sound; hold **Shift** for fine control
- **Double-click a knob** — reset it to the patch's factory value
- **Arrow keys / Home / End** on a focused knob — keyboard editing
- **Audition** — preview the unit's current voice
- **Tempo slider / − +** — change tempo live
- **Master slider** — global output volume

Step changes, knob edits, levels, tempo and patterns are remembered per patch for the session, so switching away and back keeps your tweaks. Double-clicking a knob restores that patch's original value.

## Patches

1. **NIGHT BLOOM** — 120 BPM, F minor, deep house. Warm four-on-the-floor, offbeat open hats, a rolling F–A♭–E♭ sub line, lush Fm9 → D♭maj7 → E♭add9 → Cm7 chords and a delay-soaked lead hook.
2. **TIDAL ENGINE** — 92 BPM, D minor, downtempo / trip-hop. Syncopated dusty breakbeat, deep resonant sub, slow Dm9 → B♭maj7 → Gm7 → Asus4 chords and a sparse bell-like lead.
3. **REDLINE** — 136 BPM, E minor, acid electro. Driving kick and hats, squelching high-resonance acid bass, staccato Em7 → Cmaj7 → Dsus2 → Bm7 stabs and a relentless 16th-note arp.

Each patch stores every unit's sound settings, all four 16-step patterns, and the tempo. All melodies and grooves are original compositions, not recreations of existing tracks.

## Architecture

```
src/
  data/
    patches.ts          patch types, note helpers, 3 factory patches
    patches.test.ts     validation tests for patches and music helpers
  audio/
    engine.ts           Web Audio synthesis, buses, effects and look-ahead scheduler
  main.ts               DOM rendering, controls, patch/transport state, keyboard shortcuts
  styles.css            hardware faceplates, knobs, faders, LEDs, responsive layout
```

- **Transport.** A 25 ms look-ahead scheduler queues 16th notes on `AudioContext.currentTime`. Visual step LEDs are driven by a `requestAnimationFrame` queue synced to the scheduled audio times, not by audio timers.
- **Audio graph.** Unit outputs feed a shared compressor → master gain → destination. Drums and bass use per-bus waveshapers; pads send to a generated convolution reverb; lead sends to a tempo-synced feedback delay. Per-unit level/mute gains sit before the transport bus.
- **Synthesis.** Drums are transient-built from oscillators and filtered noise. Bass and lead are subtractive voices with filter envelopes and multi-oscillator mixes. Pads stack detuned saws plus a triangle per chord note, spread with stereo panning and a slow attack/release envelope.
- **Live editing.** Knobs, faders, step toggles, tempo and mute update the active patch object immediately; the scheduler reads the current patch on the next step, so changes are heard without restarting playback.
- **Patches.** Switching patches swaps the entire patch object (tempo, patterns, params, levels) and re-renders the units without stopping the scheduler; the next scheduled step uses the new patch.

## Notes

- Desktop, 16:9-first. The interface fills the viewport and scales with CSS `clamp()` sizing.
- Audio starts on the first user gesture (browser autoplay policy). Pressing play once is enough.
- Tested in Chromium at 1280×720, 1440×900 and 1920×1080.
