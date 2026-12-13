# Generates the theme toggle lens displacement map (components/themeToggleLensMap.ts).
# Usage: python3 scripts/gen-theme-lens-map.py 40 34 9 2  -> map.png + map.b64 (needs numpy, pillow)
import numpy as np, base64, io, sys
from PIL import Image
W,H=float(sys.argv[1]),float(sys.argv[2]); S=int(sys.argv[4]) if len(sys.argv)>4 else 2  # px scale
w,h=int(W*S),int(H*S)
ys,xs=np.mgrid[0:h,0:w]+0.5
x=xs/S-W/2; y=ys/S-H/2
# superellipse-ish capsule: rounded rect with radius = H/2 (pill) -> sdf
r=min(W,H)/2
qx=np.abs(x)-(W/2-r); qy=np.abs(y)-(H/2-r)
ox=np.maximum(qx,0); oy=np.maximum(qy,0)
sd=np.hypot(ox,oy)+np.minimum(np.maximum(qx,qy),0)-r  # negative inside
inside=-sd  # distance from edge (px)
# normal
gx=np.where(qx>0, np.sign(x)*ox, 0); gy=np.where(qy>0, np.sign(y)*oy, 0)
# for points in flat region use dominant axis
flat=(qx<=0)&(qy<=0)
gx=np.where(flat&(qx>qy), np.sign(x), gx); gy=np.where(flat&(qy>=qx), np.sign(y), gy)
n=np.hypot(gx,gy)+1e-6; nx=gx/n; ny=gy/n
band=float(sys.argv[3]) if len(sys.argv)>3 else 7.0
t=np.clip(1-inside/band,0,1)
mag=t**2.2  # strong only at the rim
R=0.5+0.5*nx*mag; G=0.5+0.5*ny*mag
img=np.stack([R,G,np.full_like(R,0.5)],-1)
img=(np.clip(img,0,1)*255+0.5).astype(np.uint8)
im=Image.fromarray(img,'RGB')
im.save('map.png')
b=io.BytesIO(); im.save(b,'PNG',optimize=True)
print(len(b.getvalue()))
open('map.b64','w').write(base64.b64encode(b.getvalue()).decode())
