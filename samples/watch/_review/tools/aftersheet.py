"""python3 aftersheet.py <width: 1440|375>: after sheet = the 16 GPU views, then a row without a graphics card (n: image sequence /
stacked stills), then reduced motion (r: seven still chapters). Written to site/samples/watch/_review/after-<w>.jpg"""
import sys, os, glob, shutil, subprocess
SP = '/private/tmp/claude-501/-Users-macbook16-Personal-Cyberpunk-Repo/25ad229c-eed8-41e8-956c-c73c4bfade48/scratchpad'
REV = '/Users/macbook16/Personal/Cyberpunk Repo/site/samples/watch/_review'
w = sys.argv[1]
d = os.path.join(SP, 'after2', 'sheet-' + w)
shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
for f in sorted(glob.glob(os.path.join(SP, 'after2', 'gpu-' + w, '*.jpg'))):
    shutil.copy(f, os.path.join(d, os.path.basename(f)))
for n in ['01-home-hero', '02-home-explode', '03-home-movement', '04-home-closed', '11-watch', '16-watch-yantra']:
    f = os.path.join(SP, 'after2', 'nogpu-' + w, n + '.jpg')
    if os.path.exists(f): shutil.copy(f, os.path.join(d, 'n' + n + '.jpg'))
for f in sorted(glob.glob(os.path.join(SP, 'after2', 'rm-' + w, '*.jpg'))):
    shutil.copy(f, os.path.join(d, 'r' + os.path.basename(f)))
cols = '4' if w == '1440' else '7'
title = 'Ghatika · after (27 Nov) · ' + w + ' · 01-16 live 3D · n = no graphics card (image sequence, stacked stills) · r = reduced motion'
subprocess.run(['python3', os.path.join(SP, 'tools', 'contact.py'), d, os.path.join(REV, 'after-' + w + '.jpg'), cols, title], check=True)
