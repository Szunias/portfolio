import numpy as np,struct
def rd(f):
    b=open(f,'rb').read();i=12
    while b[i:i+4]!=b'data': i+=8+struct.unpack('<I',b[i+4:i+8])[0]; 
    n=struct.unpack('<I',b[i+4:i+8])[0]; return np.frombuffer(b[i+8:i+8+n//4*4],'<i2').reshape(-1,2).astype(np.float32)/32768
if __name__=='__main__':
    x=rd('body.wav');r=rd('ray48.wav');print(x.shape[0]/48000,r.shape[0]/48000)
    d=lambda y:20*np.log10(np.sqrt((y**2).mean())+1e-6)
    for a,b in((3.8,15.8),(16,29.7),(30,45.5),(46,63.6),(64,85.5),(86,97.5),(98,111.6),(112,131),(131.6,145)): print(a,b,round(d(x[int(a*48000):int(b*48000)]),1))
    print('ray',d(r[:16*48000]),abs(r).max())
    for a,b in((13.5,16.2),(26,30),(39,46),(56,64.2),(72.5,75),(84,86.5),(94,98.2),(105,112.3),(123,128),(129.5,132),(142,149)):
        print(a,' '.join(f'{d(x[int(t*48000):int((t+.1)*48000)]):.0f}' for t in np.arange(a,b,.1)))
