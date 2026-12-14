"""Optimize the frozen hex7 scattering network; always grade integer candidates in JS."""
import json, sys, subprocess, os
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu
from scipy.optimize import minimize

ROOT=Path(__file__).resolve().parents[1]
model="./dist/hex7-v2" if os.getenv("HEX7_VERSION")=="2" else "./dist/hex7"
mesh=json.loads(subprocess.check_output(['node','-e',f"console.log(JSON.stringify(require('{model}').mesh))"],cwd=ROOT))
io={b['name']:b['port'] for b in mesh['boundary']}
mates=np.full(136,-1)
for l in mesh['links']:
    a,b=l['a'],l['b']
    mates[a],mates[b]=b,a
I=np.array([io['in'+str(i+1)] for i in range(4)])
O=np.array([io['out'+str(i+1)] for i in range(5)])
K=np.pi*181.8/80
centers=np.array([1546.866,1548.286,1549.471,1550.824,1552.244])
C=np.array([[1,1j],[1j,1]])/np.sqrt(2)
rows=np.repeat(np.arange(136),2)
pins=(4*(rows//4)+(1-(rows%4)//2)*2+np.tile([0,1],136))
internal=mates[pins]>=0
ri=np.r_[np.arange(136),rows[internal]]
ci=np.r_[np.arange(136),mates[pins[internal]]]
def transfer(x,w,inputs,outputs):
    # Coordinates are heater phases at 1550 nm. Reverse excitations give port adjoints.
    x=x.reshape(34,4)
    L=2*np.pi*10+8
    z=10**(-3*L/200000)*np.exp(1j*(2*np.pi*4.2*L*(1000/w-1000/1550)+x[:,2:]))
    t=.94
    e=np.exp(1j*x[:,:2]*1550/w)
    h=e*(t-z)/(1-t*z)
    dh=e*(t*t-1)*1j*z/(1-t*z)**2
    s=np.einsum('ak,nk,kb->nab',C,h,C)
    entries=np.repeat(s[:,None,:,:],2,axis=1).ravel()
    arc=15*np.pi/3
    g=10**(-3*arc/200000)*np.exp(2j*np.pi*arc*(2.4/1.55+4.2*(1000/w-1000/1550)))
    A=coo_matrix((np.r_[np.ones(136),-g*entries[internal]],(ri,ci)),shape=(136,136)).tocsc()
    ext=np.r_[inputs,outputs]
    b=np.zeros((136,len(ext)),complex)
    for j,p in enumerate(ext):
        mask=pins==p
        b[rows[mask],j]=entries[mask]
    y=splu(A).solve(b)
    inc=np.zeros_like(y);mask=mates>=0;inc[mask]=g*y[mates[mask]];inc[ext,np.arange(len(ext))]=1
    modes=np.einsum('kl,nsle->nske',C,inc.reshape(34,2,2,-1))
    ni=len(inputs)
    prod=np.einsum('nko,nki->nkoi',modes[:,1,:,ni:],modes[:,0,:,:ni])+np.einsum('nko,nki->nkoi',modes[:,0,:,ni:],modes[:,1,:,:ni])
    grad=np.concatenate((prod*(1j*1550/w*h)[:,:,None,None],prod*dh[:,:,None,None]),axis=1)
    return y[outputs,:ni],grad.reshape(136,len(outputs),ni)
def matrix_loss(x,task):
    wlist=[1541.134,1554.350] if task=='C' else np.linspace(1540,1560,11)
    loss=0;grad=np.zeros(136)
    for j,w in enumerate(wlist):
        U,J=transfer(x,w,I,O[:4])
        T=np.eye(4)[[1,0,3,2]] if task=='C' and j==1 else np.eye(4)
        trace=(U*T).sum();p=(abs(U)**2).sum()+1e-15
        F=abs(trace)**2/(4*p)
        loss-=F
        grad-=np.real((np.conj(trace)*T/p-abs(trace)**2*U.conj()/p**2)[None,:,:]*J).sum(axis=(1,2))/2
        # Keep the best normalized solution away from vanishing transmission.
        for i in range(4):
            k=T[:,i].argmax();v=abs(U[k,i])**2
            if v<.08:
                loss+=2*(.08-v)**2
                grad-=8*(.08-v)*np.real(U[k,i].conj()*J[:,k,i])
    return loss/len(wlist),grad/len(wlist)
def filter_loss(x,stage):
    loss=0;grad=np.zeros(136)
    for i,ref in enumerate(centers):
        for offset in ([0] if stage==0 else [-.18,0,.18]):
            U,J=transfer(x,ref+offset,I[:1],O);u=U[:,0];j=J[:,:,0];p=abs(u)**2
            # A coherent phase-slope target can be fitted around each passband.
            residual=p.copy();residual[i]=0
            weight=12 if stage else 3
            loss+=weight*residual.sum()-np.log(.02+p[i])
            coeff=np.full(5,weight,dtype=float);coeff[i]=-1/(.02+p[i])
            grad+=2*(j*(coeff*u.conj())).real.sum(axis=1)
    return loss,grad
def codes(x):
    return np.rint(255*np.sqrt(np.clip(x,0,K)/K)).astype(int).tolist()
def main():
    task,output=sys.argv[1:3];rng=np.random.default_rng({'B':121,'C':122,'D':123}[task])
    x=K*(rng.uniform(40,210,136)/255)**2
    if len(sys.argv)>3:x=K*(np.array(json.load(open(sys.argv[3]))['dac'])/255)**2
    best=1e10
    def keep(x,loss):
        nonlocal best
        if loss<best:
            best=loss
            tmp=Path(output+'.tmp');tmp.write_text(json.dumps({'type':'hex7','topology':mesh['version'],'dac':codes(x)}));tmp.replace(output)
    for stage in range(2):
        best=1e10
        def fun(x):
            loss,grad=filter_loss(x,stage) if task=='B' else matrix_loss(x,task)
            keep(x,loss);return loss,grad
        sol=minimize(fun,x,jac=True,bounds=[(0,K)]*136,method='L-BFGS-B',options={'maxiter':250 if task=='D' else 500,'maxcor':12,'ftol':1e-11})
        x=sol.x
        print(task,stage,sol.fun,sol.nit,flush=True)
if __name__=='__main__':main()
