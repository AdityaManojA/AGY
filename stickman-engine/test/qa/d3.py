from PIL import Image
sh=Image.new('RGB',(1080,640))
for k,f in enumerate([1398,1408,1416]):
    sh.paste(Image.open('out/emu-war/frames/f%05d.png'%f).convert('RGB').resize((360,640)),(k*360,0))
sh.save('test/qa/doubt3.jpg')
