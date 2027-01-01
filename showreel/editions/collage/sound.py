import numpy as np,wave,body,au
x=au.rd('body.wav');r=au.rd(body.HERE+'in/ray-theme.wav');R=48000;L=int(body.END*R);o=np.zeros((L,2),np.float32)
def put(y,t,fi,fo):
    y=y.copy();a,b=int(fi*R),int(fo*R)
    if a: y[:a]*=np.sin(np.linspace(0,np.pi/2,a))[:,None]
    if b: y[-b:]*=np.cos(np.linspace(0,np.pi/2,b))[:,None]
    i=int(round(t*R));n=min(len(y),L-i);o[i:i+n]+=y[:n]
put(r[:int((body.OPEN+.09)*R)],0,0,.09)
for s in body.PAGES:
    tail=.12
    if s['n']=='one-means-wait':
        y=au.rd(body.HERE+'in/one-means-wait.wav')[int((s['a']-.02)*R):int((s['b']+tail)*R)]*10**(9/20); y=np.tanh(y/.8)*.8; print('omw',20*np.log10(np.sqrt((y**2).mean())),abs(y).max()); put(y,s['t']-.02,.03,.26); continue
    put(x[int((s['a']-.02)*R):int((s['b']+tail)*R)],s['t']-.02,.03,.14+tail if s['n']!='pausedeserve' else .1)
put(r[int((body.OPEN-.01)*R):int((body.OPEN-.01+body.END-body.CLOSE+.01)*R)],body.CLOSE-.01,.01,.35)
p=abs(o).max();print('peak',p);o*=min(1,.84/p)
w=wave.open('full.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes());w.close()
