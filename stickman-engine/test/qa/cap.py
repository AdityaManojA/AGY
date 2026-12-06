import json
from PIL import Image, ImageDraw
W=json.load(open('films/emu-war/words.json'))['words']
idx=[int(i*(len(W)-1)/14) for i in range(15)]
sh=Image.new('RGB',(1080,15*70));
for k,i in enumerate(idx):
    f=min(1812,round((W[i]['t0']+0.1)*30));im=Image.open('out/emu-war/frames/f%05d.png'%f).convert('RGB').crop((0,1250,1080,1440)).resize((540,95)).crop((0,12,540,82))
    d=ImageDraw.Draw(im);sh.paste(im,(0,k*70));d=ImageDraw.Draw(sh);d.text((560,k*70+25),f"want '{W[i]['w']}' f{f}",fill=(255,255,255))
sh.save('test/qa/caps.jpg')
S=json.load(open('films/emu-war/film.json'))['shots']
ids=['s08','s35']
sh=Image.new('RGB',(1440,640))
for k,f in enumerate([383,388,392,1640,1665,1680]):
    pass
sh=Image.new('RGB',(1440,1280))
for k,f in enumerate([380,386,392,396,1630,1668,1690,1705]):
    im=Image.open('out/emu-war/frames/f%05d.png'%f).convert('RGB').resize((360,640));ImageDraw.Draw(im).text((3,3),str(f),fill=(255,255,0));sh.paste(im,((k%4)*360,(k//4)*640))
sh.save('test/qa/doubt2.jpg',quality=85)
print([(s['id'],s['t0'],s['t1']) for s in S if s['id'] in('s08','s35')])
