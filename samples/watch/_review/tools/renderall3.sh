#!/bin/zsh
# Round 3, pass 2: studio stills with the glossier bridges, the configurator's still layers (no graphics card), the craft film.
SP=/private/tmp/claude-501/-Users-macbook16-Personal-Cyberpunk-Repo/25ad229c-eed8-41e8-956c-c73c4bfade48/scratchpad
IMG="/Users/macbook16/Personal/Cyberpunk Repo/site/samples/watch/img"; V="/Users/macbook16/Personal/Cyberpunk Repo/site/samples/watch/video"
mkdir -p $SP/r3 $SP/r3l "$IMG/cfg"
cd $SP/r3 && rm -f *.png(N)
A=""; for d in pichola sandstone monsoon ivory aravalli; do A="$A dial-$d.png m=prahar&d=$d&yaw=-0.42&pitch=0.1&zoom=0.9 1200 825"; done
for m in prahar nimisha yantra; do case $m in prahar) c="d=pichola&metal=steel&s=cognac";; nimisha) c="d=sandstone&metal=rose&s=ink";; yantra) c="d=monsoon&metal=steel&s=bracelet";; esac
A="$A $m.png m=$m&$c&yaw=-0.55&pitch=0.16&zoom=0.72 960 1200 $m-dial.png m=$m&$c&yaw=-0.12&pitch=0.05&zoom=0.31 1000 1000 $m-back.png m=$m&$c&flip=1&yaw=0.3&pitch=0.1&zoom=0.39&shadow=0 1000 1000 $m-side.png m=$m&$c&yaw=-1.25&pitch=0.1&zoom=0.46 1000 1000"; done
node ../tools/render.js mv-raw.png "m=prahar&flip=1&yaw=0.05&pitch=0.0&zoom=0.28&raw=1&shadow=0&t=1.3&bg=1" 1600 900 mv-fin.png "m=prahar&flip=1&yaw=0.05&pitch=0.0&zoom=0.28&shadow=0&t=1.3&bg=1" 1600 900 ${=A} | grep -v '^ok'
for f in *.png; do b=${f%.png}; case $b in mv-*) ffmpeg -loglevel error -y -i $f -q:v 4 "$IMG/$b.jpg";; *) /opt/homebrew/bin/cwebp -quiet -q 82 -alpha_q 90 $f -o "$IMG/$b.webp";; esac; done
python3 -c "
from PIL import Image; im=Image.open('$IMG/mv-fin.jpg'); im.save('$IMG/j-winding.jpg',quality=76,optimize=True,progressive=True)"
echo STILLS_DONE
# configurator layers, framed exactly like the model's poster: case (bottom), dial, strap (top); and the caseback per metal
cd $SP/r3l && rm -f *.png(N)
L=""; for m in prahar nimisha yantra; do case $m in prahar) sd=pichola; sm=steel; ss=cognac;; nimisha) sd=sandstone; sm=rose; ss=ink;; yantra) sd=monsoon; sm=steel; ss=bracelet;; esac
  F="m=$m&yaw=-0.55&pitch=0.16&zoom=0.72"
  for mt in steel titanium rose yellow; do L="$L $m-case-$mt.png $F&d=$sd&metal=$mt&s=$ss&layer=case 960 1200 $m-back-$mt.png $F&d=$sd&metal=$mt&s=$ss&flip=1 960 1200"; done
  for d in pichola sandstone monsoon ivory aravalli; do L="$L $m-dial-$d.png $F&d=$d&metal=$sm&s=$ss&layer=dial 960 1200"; done
  for st in cognac ink sand bracelet; do for mt in steel titanium rose yellow; do
    if [[ $st == bracelet && ( $mt == rose || $mt == yellow ) ]]; then continue; fi
    L="$L $m-strap-$st-$mt.png $F&d=$sd&metal=$mt&s=$st&layer=strap 960 1200"; done; done
done
node ../tools/render.js ${=L} | grep -v '^ok'
for f in *.png; do /opt/homebrew/bin/cwebp -quiet -q 80 -alpha_q 85 -m 6 $f -o "$IMG/cfg/${f%.png}.webp"; done
echo LAYERS_DONE $(ls "$IMG/cfg" | wc -l)
# the craft film: caseback, lift-off, dial
cd $SP && rm -rf fa fb fc && mkdir fa fb fc
node tools/frames.js fa "m=prahar&flip=1&shadow=0&bd=1" 1280 720 130 30 "[null, 0.16 - t*0.07, 0.05 + t*0.02, 0.28 - t*0.02]"
node tools/frames.js fb "mode=explode&bd=1" 1280 720 130 30 "[0.10 + (t/4.33)*0.2, null, null, null]"
node tools/frames.js fc "m=prahar&shadow=0&bd=1" 1280 720 130 30 "[null, -0.32 + t*0.09, 0.08, 0.39 - t*0.025]"
for s in fa fb fc; do ffmpeg -loglevel error -y -framerate 30 -i $s/f%04d.jpg -c:v libx264 -crf 16 -pix_fmt yuv420p $s.mp4; done
ffmpeg -loglevel error -y -i fa.mp4 -i fb.mp4 -i fc.mp4 -filter_complex "[0][1]xfade=transition=fade:duration=0.7:offset=3.6[ab];[ab][2]xfade=transition=fade:duration=0.7:offset=7.2,fade=t=in:st=0:d=0.4" -an -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart "$V/macro.mp4"
ffmpeg -loglevel error -y -ss 1.5 -i "$V/macro.mp4" -frames:v 1 -q:v 5 "$V/macro-poster.jpg"
echo FILM_DONE
echo ALL_DONE
