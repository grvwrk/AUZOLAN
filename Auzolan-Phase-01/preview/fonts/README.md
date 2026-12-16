# Fonts for the Auzolan visual lab

## What is bundled

| Family | Files | Licence | Status |
|---|---|---|---|
| Inter, Inter Display | `inter/*.otf` | SIL OFL 1.1 (Debian copyright file shipped as `inter/LICENSE-Inter.txt`) | Bundled; licence text read in the build environment |

## What is NOT bundled (and why)

The other candidate fonts could not be obtained: the build environment had no network access, and none were installed.
**Until you add them, the lab renders labelled fallbacks.** The Typography section shows, per font, whether the real file loaded (it measures rendering; it does not assume).

| Candidate | Role | Expected file path (relative to this folder) |
|---|---|---|
| Space Grotesk | Display (A, C) | `space-grotesk/SpaceGrotesk-Variable.ttf` |
| JetBrains Mono | Mono (A) | `jetbrains-mono/JetBrainsMono-Variable.ttf` |
| Instrument Serif | Display (B) | `instrument-serif/InstrumentSerif-Regular.ttf`, `InstrumentSerif-Italic.ttf` |
| Geist | Body (B) | `geist/Geist-Variable.ttf` |
| IBM Plex Mono | Mono (B) | `ibm-plex-mono/IBMPlexMono-Regular.ttf`, `IBMPlexMono-Medium.ttf` |
| IBM Plex Sans | Body (C) | `ibm-plex-sans/IBMPlexSans-Regular.ttf`, `-Medium.ttf`, `-SemiBold.ttf` |
| Space Mono | Mono (C) | `space-mono/SpaceMono-Regular.ttf`, `SpaceMono-Bold.ttf` |

If a font is installed system-wide on your computer, the lab uses it automatically (`local()` is tried first).

## Licences: NOT verified here

I believe these families are distributed under the SIL Open Font License, but **I could not verify that in this environment**. Before shipping any of them, confirm the licence on the official download page (Google Fonts, or the vendor repository) and keep the licence file beside the font files. If the licence does not permit web embedding, do not ship it.

## Console noise

A missing optional font causes a harmless "failed to load resource" line in the browser console. That is expected until the files are added.
