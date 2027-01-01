# 9. Sound: tones synthesised in the module, played by blood-web's audio adapter

Date: 2027-01-01. Status: accepted.

## Context

The game had no sound. blood-web has an optional Web Audio adapter (`blood-audio.min.js`,
12 KB, 4 KB compressed) that plays raw samples sent in a command buffer, so sound needs no
JavaScript of the project's own. It can load samples from a URL or take them from the
module.

## Decision

- Six effects (place, remove, undo, refuse, press, level complete), each one to four
  notes: a sine with a little third harmonic, faded in over 2 ms and out to silence.
  `packages/app/sound.blood` computes them at 24 kHz mono when they are first needed.
- The adapter is vendored next to the WebGL2 one and pinned by hash.
- The samples are sent, and the audio unlocked, with the first sound a touch causes.
  Browsers refuse audio before the page has been touched; a sound caused by anything else
  before that (a level completing in a restored game) is dropped.
- One voice per effect: playing an effect again restarts it, so a fast drag cannot stack
  sounds.
- "Sound: on / off" in the menu, stored under `blood-factory.sound`.

## Why

- No audio files: nothing to download, license or keep in the repository, and the effects
  can be changed by editing a table of notes.
- 0.6 seconds of samples in all, about 58 KB sent to the page once.
- Effects only, no music: a factory game is played for a long time, often with something
  else playing.

## Consequences

- The page downloads 12 KB more (one script).
- Whether iOS Safari accepts the unlock depends on blood-web applying the command inside
  the touch event; this was not verified on a device. If it does not, the game is silent
  and nothing else changes.
- The headless browser test can only check that the adapter is loaded and that playing
  sounds raises no error.
