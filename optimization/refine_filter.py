"""Refine passband phase slope, peak location and leakage before integer verification."""
import json, sys
from pathlib import Path
import numpy as np
from scipy.optimize import minimize
from search import K, I, O, centers, codes, transfer
target_ids=[int(v)-1 for v in sys.argv[3]]
startfile,out=sys.argv[1:3]
x0=K*(np.array(json.load(open(startfile))['dac'])/255)**2
def objective(x):
    loss=.003*np.sum((x-x0)**2)
    grad=.006*(x-x0)
    for i in target_ids:
        seq=[];dseq=[]
        for offset in np.linspace(-.32,.32,17):
            U,J=transfer(x,centers[i]+offset,I[:1],O);v=U[i,0];dv=J[:,i,0];p=abs(v)**2
            seq.append(v);dseq.append(dv/(v+1e-20))
            if abs(offset)<1e-8:
                mask=np.arange(5)!=i
                loss+=130*sum(abs(U[mask,0])**2)
                grad+=260*(J[:,mask,0]*U[mask,0].conj()).real.sum(axis=1)
            goal=.70-.9*offset**2
            loss+=(p-goal)**2
            grad+=4*(p-goal)*(dv*v.conjugate()).real
        seq=np.array(seq);dseq=np.array(dseq)
        phase=np.unwrap(np.angle(seq))
        slopes=np.diff(phase)/.04
        residual=slopes-np.mean(slopes)
        loss+=.18*sum(residual**2)
        grad+=.36*(residual[:,None]*np.diff(dseq.imag,axis=0)/.04).sum(axis=0)
        # Keep a single dominant local maximum near the reference.
        for a in [-.55,.55]:
            U,J=transfer(x,centers[i]+a,I[:1],O);v=U[i,0];over=max(0,abs(v)**2-.51)
            loss+=over**2;grad+=4*over*(J[:,i,0]*v.conjugate()).real
    return loss,grad
best=1e9
def fun(x):
    global best
    l,g=objective(x)
    if l<best:
        best=l;Path(out+'.tmp').write_text(json.dumps({'type':'hex7','dac':codes(x)}));Path(out+'.tmp').replace(out)
    return l,g
s=minimize(fun,x0,jac=True,bounds=[(0,K)]*136,method='L-BFGS-B',options={'maxiter':int(sys.argv[4]),'ftol':1e-11});print(s.fun,flush=True)
