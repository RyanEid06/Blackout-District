from pathlib import Path
import subprocess, json, wave
import numpy as np
from kokoro_onnx import Kokoro
lines={
"deploy":("Signal found. Keep the main junction clear.",.99),
"hounds":("Movement low to the ground. Hounds inbound.",1.04),
"boss":("Colossus on approach. Watch for the exposed plate.",.99),
"storm":("A pressure front is closing. Move toward the beacon.",1.03),
"clear":("Sector secure. Resupply before the next wave.",.96),
}
model=Kokoro("kokoro-v1.0.int8.onnx","voices-v1.0.bin")
out=Path("clips"); out.mkdir(exist_ok=True)
manifest={}
for key,(line,speed) in lines.items():
    samples,sr=model.create(line,voice="am_michael",speed=speed,lang="en-us")
    signal=np.abs(samples)
    audible=np.flatnonzero(signal>0.009)
    first=max(0,audible[0]-int(.04*sr)); last=min(len(samples),audible[-1]+int(.14*sr))
    raw=np.int16(np.clip(samples[first:last],-1,1)*32767)
    with wave.open(str(out/(key+".wav")),"wb") as w:
        w.setparams((1,2,sr,len(raw),"NONE","not compressed"))
        w.writeframes(raw.astype("<i2").tobytes())
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(out/(key+".wav")),"-af","highpass=f=185,lowpass=f=3850,acompressor=threshold=0.10:ratio=2:attack=10:release=80:makeup=1.5,alimiter=limit=0.78:level=false:latency=true","-c:a","libmp3lame","-b:a","64k",str(out/(key+".mp3"))],check=True)
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(out/(key+".mp3"))]))
    manifest[key]={"text":line,"duration":duration,"bytes":(out/(key+".mp3")).stat().st_size}
print(json.dumps(manifest,indent=2))
(out/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
