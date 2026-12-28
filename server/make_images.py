from PIL import Image, ImageDraw
import random
W,H=1200,800
def canvas(a,b):
    im=Image.new('RGB',(W,H)); d=ImageDraw.Draw(im)
    for y in range(H): d.line([(0,y),(W,y)],fill=tuple(int(a[i]+(b[i]-a[i])*y/H) for i in range(3)))
    return im,d
def house(d,x,y,w,roof,wall='#efe6d3'):
    d.rectangle([x,y,x+w,y+170],fill=wall)
    d.polygon([(x-60,y+10),(x+30,y-90),(x+w-30,y-90),(x+w+60,y+10)],fill=roof)
    for i in range(4):
        px=x+30+i*(w-60)/4; d.rectangle([px,y+50,px+(w-60)/4-30,y+170],fill='#7a5538'); d.rectangle([px+8,y+58,px+(w-60)/4-38,y+125],fill='#f7d98c')
def outside(kind,out):
    im,d=canvas((244,190,150) if kind!='sea' else (150,200,230),(252,235,205))
    d.ellipse([900,90,1020,210],fill='#fff3cf')
    for i,c in enumerate(['#8fa9a3','#5f857c','#3d655d']):
        random.seed(i+len(kind)); y=330+i*80
        d.polygon([(0,H)]+[(x,y+random.randint(-90,60)) for x in range(0,1301,150)]+[(W,H)],fill=c)
    d.rectangle([0,620,W,H],fill='#3f7f9c' if kind=='sea' else '#8a9a62')
    house(d,330,450,540,'#2e3b45' if kind!='mountain' else '#6b3f30')
    im.save(out,quality=85)
def room(kind,wall,out):
    im,d=canvas(wall,wall); d.rectangle([0,560,W,H],fill='#b98a5e')
    for x in range(-200,1400,110): d.line([(x,800),(600+(x-600)*.55,560)],fill='#a57a50',width=3)
    d.rectangle([760,110,1090,420],fill='#bfe0e8',outline='#6b4a31',width=18); d.line([(925,110),(925,420)],fill='#6b4a31',width=12)
    if kind=='room':
        d.rounded_rectangle([130,440,660,660],30,fill='#f4efe6'); d.rounded_rectangle([160,400,320,480],25,fill='#fff'); d.rounded_rectangle([130,540,660,660],30,fill='#c8552b')
    elif kind=='kitchen':
        d.rectangle([100,420,700,640],fill='#2f6f66'); d.rectangle([80,400,720,430],fill='#e9e2d0')
        for x in (180,330,480): d.ellipse([x,350,x+90,405],fill='#444'); d.rectangle([x,470,x+90,480],fill='#e9e2d0')
    else:
        d.rounded_rectangle([140,430,640,560],40,fill='#2f6f66'); d.rounded_rectangle([110,520,670,650],30,fill='#3d847a'); d.ellipse([760,560,1040,640],fill='#6b4a31')
    im.save(out,quality=85)
for k,w in (('hanok',(238,228,205)),('sea',(214,231,234)),('mountain',(226,220,206))):
    outside(k,f'seed-images/{k}.jpg')
    for r in ('room','kitchen','lounge'): room(r,w,f'seed-images/{k}-{r}.jpg')

# 저녁 분위기: 전체를 어둡게 하고 따뜻한 조명을 번지게 함
from PIL import ImageChops, ImageFilter, ImageEnhance
import glob
for f in glob.glob('seed-images/*.jpg'):
    im=Image.open(f).convert('RGB')
    light=Image.new('RGB',im.size)
    mask=im.convert('HSV').point(lambda v:v).split()
    glow=Image.new('L',im.size)
    glow.putdata([255 if r>225 and g>180 and b<170 else 0 for r,g,b in im.getdata()])
    night=ImageChops.multiply(im,Image.new('RGB',im.size,(95,105,150)))
    night.paste(im,(0,0),glow)
    light.paste((255,170,70),(0,0),glow.filter(ImageFilter.GaussianBlur(45)))
    ImageChops.screen(night,light).save(f,quality=88)
