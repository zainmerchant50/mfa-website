import wave
from pocketsphinx import Decoder
txt="hi i'm zane i'm an a c c a qualified accountant with ten years of experience including audit work at p w c new york i help small businesses get clear answers on their books and taxes that can mean cleaning up quick books closing the month getting ready for an audit or understanding what your profit and cash are telling you i also work on u s tax forms like the ten forty with schedule c the ten sixty five and estimated taxes and i can show you where a i helps with accounting and what still needs a person to check send me your question and any reports first so we can use our time on answers you'll leave with clear next steps"
w=wave.open('a.wav');b=w.readframes(w.getnframes())
d=Decoder(lm=None,samprate=16000,beam=1e-80,pbeam=1e-80,wbeam=1e-60)
miss=[x for x in set(txt.split()) if d.lookup_word(x) is None];print('missing',miss)
d.set_align_text(txt);d.start_utt();d.process_raw(b,full_utt=True);d.end_utt()
print(' '.join(f"{s.word}@{s.start_frame/100:.2f}" for s in d.seg()))
