"""python3 contact.py <dir> <out.jpg> <cols> <title>: a labelled contact sheet of every jpg in <dir>, sorted by name."""
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
d, out, cols, title = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
files = sorted(glob.glob(os.path.join(d, '*.jpg')))
ims = [Image.open(f).convert('RGB') for f in files]
tw = 420 if ims[0].width > 900 else 210
th = int(ims[0].height * tw / ims[0].width)
pad, lab, head = 14, 22, 44
rows = (len(ims) + cols - 1) // cols
W = cols * tw + (cols + 1) * pad; H = head + rows * (th + lab + pad) + pad
sheet = Image.new('RGB', (W, H), (236, 239, 238))
dr = ImageDraw.Draw(sheet)
try: f1 = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 20); f2 = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 12)
except Exception: f1 = f2 = ImageFont.load_default()
dr.text((pad, 12), title, fill=(14, 34, 50), font=f1)
for i, (im, f) in enumerate(zip(ims, files)):
    r, c = divmod(i, cols); x = pad + c * (tw + pad); y = head + r * (th + lab + pad)
    sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, y))
    dr.rectangle([x - 1, y - 1, x + tw, y + th], outline=(180, 186, 190))
    dr.text((x, y + th + 5), os.path.basename(f)[:-4], fill=(79, 95, 106), font=f2)
sheet.save(out, quality=82)
print(out, sheet.size)
