from PIL import Image, ImageDraw
import json
S={s['id']:s for s in json.load(open('films/emu-war/film.json'))['shots']}
fs=[int((S[i]['t0']+S[i]['t1'])*15) for i in ['s18','s20','s27','s32','s24','s08','s35','s09']]
print(fs)
sh=Image.new('RGB',(1440,1280))
for k,f in enumerate(fs):
    im=Image.open('out/emu-war/frames/f%05d.png'%f).convert('RGB').resize((360,640));d=ImageDraw.Draw(im)
    d.line((0,416,360,416),fill=(255,0,255));d.line((0,480,360,480),fill=(255,0,255));d.text((3,3),str(f),fill=(255,255,0))
    sh.paste(im,((k%4)*360,(k//4)*640))
sh.save('test/qa/doubt.jpg',quality=85)
