"""Run after Expo prebuild, before Gradle. Downloads are pinned and verified."""
import hashlib
from pathlib import Path
from urllib.request import urlopen
import shutil

root=Path(__file__).resolve().parent / 'android/app'
for name,url,digest in [
 ('libs/vosk.aar','https://repo.maven.apache.org/maven2/com/alphacephei/vosk-android/0.3.47/vosk-android-0.3.47.aar','e3b82bb877753569f5e5f007807e4bc6165c34ba04e772d1df93552af0d27ffa'),
 ('libs/jna.aar','https://repo.maven.apache.org/maven2/net/java/dev/jna/jna/5.13.0/jna-5.13.0.aar','3a03daf5a7212201c3a9b44f734dfc9babb3addcb5cbfa639f9f535e887925c0'),
 ('src/main/assets/english.zip','https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip','30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498')]:
    dst=root/name
    dst.parent.mkdir(parents=True,exist_ok=True)
    if dst.exists() and hashlib.sha256(dst.read_bytes()).hexdigest()==digest:
        continue
    tmp=dst.with_suffix('.part')
    with urlopen(url,timeout=120) as src,tmp.open('wb') as f:
        shutil.copyfileobj(src,f)
    if hashlib.sha256(tmp.read_bytes()).hexdigest()!=digest:
        raise ValueError(name)
    tmp.replace(dst)

for name in ("Apache-2.0.txt","JNA-LICENSE.txt","Ionicons-LICENSE.txt","Speech-NOTICE.txt"):
    shutil.copyfile(root.parents[2]/"docs"/name,root/"src/main/assets"/name)
