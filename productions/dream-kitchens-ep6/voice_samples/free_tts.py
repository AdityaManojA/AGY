"""Free Malayalam TTS samples: AI4Bharat Indic Parler-TTS (Harish) and Meta MMS-TTS.
Run: ~/.venvs/indic-tts/Scripts/python free_tts.py [parler|mms] [lines.txt]
Without lines.txt it renders the hook line in a few delivery styles."""
import sys
from pathlib import Path
import soundfile as sf
import torch

HERE = Path(__file__).resolve().parent
HOOK = "വില കൂടിയ മെറ്റീരിയൽസ് ഉപയോഗിച്ചിട്ടും കിച്ചൺ പ്രീമിയം ആയി തോന്നുന്നില്ലേ? കാരണം ഇതാണ്."
dev = "cuda" if torch.cuda.is_available() else "cpu"
which = sys.argv[1] if len(sys.argv) > 1 else "parler"

STYLES = {
    "calm": "Harish speaks in a calm, clear and moderately paced voice with a neutral, confident tone. The recording is of very high quality, with the speaker's voice sounding clear and very close up.",
    "warm": "Harish speaks in a warm, friendly and slightly expressive voice at a moderate pace. The recording is of very high quality, with no background noise and the voice sounding very close up.",
    "deep": "Harish speaks in a deep, low-pitched and slow, authoritative voice. The recording is of very high quality, with the speaker's voice sounding clear and very close up.",
}

if which == "parler":
    from parler_tts import ParlerTTSForConditionalGeneration
    from transformers import AutoTokenizer
    name = "ai4bharat/indic-parler-tts"
    model = ParlerTTSForConditionalGeneration.from_pretrained(name).to(dev)
    tok = AutoTokenizer.from_pretrained(name)
    dtok = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
    sr = model.config.sampling_rate

    def say(text, desc, out, seed=7):
        torch.manual_seed(seed)  # sampling-based: fixed seed makes a take repeatable
        d = dtok(desc, return_tensors="pt").to(dev)
        p = tok(text, return_tensors="pt").to(dev)
        a = model.generate(input_ids=d.input_ids, attention_mask=d.attention_mask, prompt_input_ids=p.input_ids, prompt_attention_mask=p.attention_mask)
        audio = a.cpu().numpy().squeeze()
        assert audio.size > sr * 0.5, f"empty audio for {out}"
        sf.write(out, audio, sr)
        print(f"{out.name}: {audio.size / sr:.2f} s")

    if len(sys.argv) > 2:
        style = STYLES[sys.argv[3]] if len(sys.argv) > 3 else STYLES["calm"]
        for i, line in enumerate(Path(sys.argv[2]).read_text(encoding="utf8").splitlines(), 1):
            say(line, style, HERE / f"harish_L{i:02d}.wav")
    else:
        for k, desc in STYLES.items():
            say(HOOK, desc, HERE / f"4_parler_harish_{k}.wav")
else:
    from transformers import AutoTokenizer, VitsModel
    name = "facebook/mms-tts-mal"
    model = VitsModel.from_pretrained(name).to(dev)
    tok = AutoTokenizer.from_pretrained(name)
    torch.manual_seed(7)
    with torch.no_grad():
        audio = model(**tok(HOOK, return_tensors="pt").to(dev)).waveform.cpu().numpy().squeeze()
    out = HERE / "5_mms_malayalam.wav"
    sf.write(out, audio, model.config.sampling_rate)
    print(f"{out.name}: {audio.size / model.config.sampling_rate:.2f} s")
