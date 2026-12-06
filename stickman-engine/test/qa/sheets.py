import json
from PIL import Image, ImageDraw
F='out/emu-war/frames/f%05d.png'
d=json.load(open('films/emu-war/film.json'));fps=30
shots=d['shots'];N=1813
def fr(t):return min(N-1,max(0,int(round(t*fps))))
tiles=[]
for s in shots:
    a=fr(s['t0']);b=min(N-1,fr(s['t1'])-1);m=(a+b)//2
    for f in (a,m,b):
        im=Image.open(F%f).convert('RGB').resize((360,640));dr=ImageDraw.Draw(im)
        dr.rectangle((0,0,150,16),fill=(0,0,0));dr.text((2,2),f"{s['id']} f{f}",fill=(255,255,0))
        tiles.append(im)
print(len(shots))
per=6  # shots per sheet (18 tiles... 3 per row, 6 rows too tall) -> 3 shots per row, 3 rows=9 shots
per=9
for i in range(0,len(shots),per):
    ch=tiles[i*3:(i+per)*3];rows=(len(ch)+2)//3
    sh=Image.new('RGB',(1080,640*rows))
    for k,t in enumerate(ch):sh.paste(t,((k%3)*360,(k//3)*640))
    sh.save(f'test/qa/sheet{i//per}.jpg',quality=80)
