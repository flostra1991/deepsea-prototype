# DeepSea M4L Source Notes

This folder is an editable source scaffold for a Max for Live Audio Effect device based on the provided artwork.

## Yes, this is makable

The concept is technically straightforward in Max for Live:

- A background image can be embedded into the device and shown permanently in Presentation Mode.
- `Depth` can be exposed as a normal Live parameter with a vertical slider or `live.slider`.
- `Moon Phase` can be exposed as a normal Live parameter while being drawn as a custom curved control with `jsui`.
- Both parameters can appear in Ableton Live's automation list if they are backed by `live.*` parameter objects.
- The patch can open ready to use in Live once the final `.amxd` is assembled and saved in Max.

## Recommended build

### UI layer

- Background: `fpic` with the PNG embedded into the device.
- Depth control: `live.slider` in vertical mode, range `0..100`.
- Moon Phase parameter backend: `live.numbox` or `live.slider` hidden in Presentation, range `0..1`.
- Moon Phase visual control: `jsui` using `moon_phase_arc.js`, connected to the hidden Live parameter object so automation and host recall work correctly.

### DSP layer

Map the controls like this:

#### Depth `0..100`

This should make the sound darker, softer, more distant:

- Lower a low-pass cutoff from about `18000 Hz` toward `700 Hz`.
- Add gentle high-frequency damping with an extra low-pass or shelving stage.
- Blend in a short diffuse reverb / early reflection layer for distance.
- Slightly reduce dry attack and add a small output trim to simulate depth and pressure.

#### Moon Phase `0..1`

This should feel tidal and mysterious rather than obvious:

- Modulate a subtle allpass / phaser / comb texture.
- Move a secondary resonant band slowly across the spectrum.
- Add small stereo or tone drift so the texture changes over time.
- Keep the range restrained so it stays musical and ambient.

## Suggested parameter mapping

These are good starting values for tuning:

### Depth mapping

- LPF cutoff: `cutoff = 700 + pow(1 - depthNorm, 2.2) * 17300`
- Distance reverb send: `0.03 -> 0.28`
- HF damping mix: `0.0 -> 0.55`
- Output trim: `0 dB -> -4 dB`

### Moon Phase mapping

- Modulation rate: `0.03 Hz -> 0.28 Hz`
- Modulation depth: `0.02 -> 0.18`
- Resonant center drift: `350 Hz -> 2400 Hz`
- Texture mix: `0.05 -> 0.22`

## Layout notes for your current artwork

Based on the provided PNG proportions (`2284 x 1704`), the visual concept is already very suitable for M4L:

- The central vertical shaft is a natural place for the `Depth` control.
- The upper moon arc is a natural place for the `Moon Phase` control.
- The art has enough contrast that transparent or lightly styled controls can sit on top without breaking the look.

For production, I would recommend exporting the background as:

- PNG with transparency if needed
- ideally around `1142 x 852` or `1522 x 1136` for a lighter device footprint

The current PNG is usable as-is, but it is larger than necessary for a device UI.

## Realistic time estimate

If the artwork is final and we only need one polished device:

- First working prototype: about `3-5 hours`
- Polished visual alignment and parameter tuning: about `1-3 more hours`
- Final tested deliverable with embedded assets and cleanup: about `1-2 more hours`

So a realistic total is:

- `1 day` for a strong first complete version
- `1-2 days` if we include tuning passes and visual refinement

## What I would need from you for the final `.amxd`

- Final artwork export, preferably PNG
- Device size target in Live, if you want a very specific width/height
- Whether you want the Moon control to be:
  - a true curved draggable arc
  - or a standard hidden Live control with a custom JSUI overlay
- Whether you want the underwater effect to stay subtle or become dramatic at maximum depth

## Important limitation

I can prepare the source, parameter logic, and JSUI control script here, but the final `.amxd` still needs to be opened and saved in Max for Live to guarantee that it is immediately ready inside Ableton Live.

That final assembly/testing step is best done in:

- Max 8
- Ableton Live with Max for Live installed

## Proposed patch structure

1. `fpic` background in Presentation Mode
2. `live.slider` named `Depth`
3. hidden `live.numbox` named `Moon Phase`
4. `jsui moon_phase_arc.js` for the curved visual interaction
5. audio chain:
   - input
   - low-pass / damping stage
   - diffuse space / distance stage
   - modulation texture stage
   - output gain
6. `autopattr` / `pattrstorage` for reliable state recall if needed

## Files in this folder

- `moon_phase_arc.js`: editable JSUI control logic for the curved moon slider

