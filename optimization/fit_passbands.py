"""Fit complex passbands against a linear-phase reference and suppress off-port leakage."""
import json, sys
from pathlib import Path
import numpy as np
from scipy.optimize import minimize
from search import K, I, O, centers, codes, transfer
startfile,out,ids=sys.argv[1:4];ids=[int(v)-1 for v in ids]
x0=K*(np.array(json.load(open(startfile))['dac'])/255)**2
params=[]
for i in ids:
    s=[transfer(x0,centers[i]+a,I[:1],O)[0][i,0] for a in [-.01,0,.01]]
    params.extend([np.angle(s[1]),np.clip(np.angle(s[2]*s[0].conjugate())/.02,-50,50)])
def objective(x):
    grad=np.zeros_like(x);loss=.002*np.sum((x[:136]-x0)**2);grad[:136]=.004*(x[:136]-x0)
    for pos,i in enumerate(ids):
        theta,tau=x[136+2*pos:138+2*pos]
        for off in [-.55,-.32,-.24,-.16,-.08,0,.08,.16,.24,.32,.55]:
            U,J=transfer(x[:136],centers[i]+off,I[:1],O);u=U[:,0];j=J[:,:,0]
            if abs(off)>.4:
                gap=max(0,abs(u[i])**2-.5);loss+=gap**2;grad[:136]+=4*gap*np.real(j[:,i]*u[i].conj());continue
            target=.84*np.exp(-1.4*off**2+1j*(theta+tau*off));r=u[i]-target
            loss+=abs(r)**2;grad[:136]+=2*(j[:,i]*r.conj()).real
            d=2*(-1j*target*r.conj()).real
            grad[136+2*pos:138+2*pos]+=d*np.array([1,off])
            if off==0:
                mask=np.arange(5)!=i;loss+=36*sum(abs(u[mask])**2)
                grad[:136]+=72*np.real(j[:,mask]*u[mask].conj()).sum(axis=1)
    return loss,grad
best=1e10
def fun(x):
    global best
    l,g=objective(x)
    if l<best:
        best=l;tmp=Path(out+'.tmp');tmp.write_text(json.dumps({'type':'hex7','dac':codes(x[:136])}));tmp.replace(out)
    return l,g
r=minimize(fun,np.r_[x0,params],jac=True,method='L-BFGS-B',bounds=[(0,K)]*136+[(None,None),(-80,80)]*len(ids),options={'maxiter':int(sys.argv[4]),'maxcor':16,'ftol':1e-12});print(r.fun)
