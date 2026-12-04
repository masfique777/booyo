# Credits

© 2026 Masfique Mehedi. Booyo™. Booyo's own code and content are all rights reserved (see [LICENSE](LICENSE)).
The third-party parts below are used under their own licenses.

## Booyo voice (natural)
The bundled voice clips in `voice/*.m4a` were generated offline with **Kokoro-82M v1.0** (int8 ONNX build via
[kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx), MIT), voice **af_heart** ("Warm Momma", v3.8: speed 0.93, natural pitch, no pitch shift or treble boost; v3.7 used af_aoede "Sparkly Booyo").

- Model: [hexgrad/Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M). **License: Apache License 2.0** (model weights).
  Full license text: <https://www.apache.org/licenses/LICENSE-2.0> (plain text: <https://www.apache.org/licenses/LICENSE-2.0.txt>).
- Training data (per the model card): "trained exclusively on permissive/non-copyrighted audio data": public-domain audio,
  audio under Apache/MIT-style licenses, and synthetic audio from closed TTS providers used with permission;
  CC BY audio included: Koniwa `tnc` ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)) and
  SIWIS ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Apache-2.0 allows commercial use and redistribution of the generated audio. No voice cloning; the voice is not a real person.
- Phonemes: espeak-ng via espeakng-loader / phonemizer (used only at build time; nothing of it ships in the app).
- Chosen after comparing Kokoro af_heart / af_bella / af_nicole / af_sarah and Piper kristin / ljspeech (public-domain data).
  Rejected for licensing: Piper hfc_female (CC BY-NC-SA dataset), lessac and voices fine-tuned from it (Blizzard 2013 license).
- Quality checks at build time: Whisper (faster-whisper) transcription of every clip, clipping/duration checks, loudness levelling.

## Everything else
Booyo's code, pictures (emoji are drawn by your device's own fonts), music (generated live with Web Audio) and
stories/lyrics are original. No third-party code, fonts, analytics or trackers ship in the app.
Made by Savir and his dad.
