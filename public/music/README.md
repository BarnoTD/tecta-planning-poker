# Tecta — Custom Music

Drop an audio file here to set the app's main theme.

## Supported Formats

- `theme.mp3`
- `theme.ogg`
- `theme.wav`

Only one file is needed. The app checks for them in order: `mp3` → `ogg` → `wav`.

## How It Works

1. Place your audio file in `public/music/theme.*`
2. The app loads it via Web Audio API and loops it continuously during voting/reveal/discussion phases
3. Respects the Settings panel volume slider and mute toggle
4. Falls back to the synth ambient drone if no file is found

## Volume

The theme plays at 50% of the master volume. Adjust from Settings panel.

## No File? No Problem.

If `public/music/` is empty (or only contains this README), the app uses the built-in synth oscillator ambient music instead.
