import os,sys,json,random,math,time,hashlib
from pathlib import Path
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
import onnx
from onnxruntime.quantization import quantize_dynamic,QuantType
import onnxruntime as ort
ROOT=Path(os.environ["CREOLE_BUILD_ROOT"]).resolve()
sys.path.insert(0,str(ROOT/'creole'))
from creole import model,pimc
from creole.beliefbatch import build, W, N_ACT
from creole.deck import RANKS
from creole.bridge.auction import AuctionState
torch.set_num_threads(1)
class ExportBid(nn.Module):
 def __init__(self,net):
  super().__init__();self.net=net
 def forward(self,x,events,rel,systems):
  T=x.shape[0]
  z=self.net.inp(x[None])+self.net.tok(events[None])+self.net.who(rel[None])+self.net.pos(torch.arange(T))+ (self.net.sys_us(systems[0])+self.net.sys_them(systems[1]))[None,None]
  # Implement the exact scaled dot-product causal attention with ONNX-compatible ops;
  # no card head, no hidden cards, no Monte-Carlo.
  mask=torch.triu(torch.ones((T,T),dtype=torch.bool),diagonal=1)
  for blk in self.net.core:
   a=blk.attn; q,k,v=a.qkv(blk.ln1(z)).view(1,T,3,a.h,-1).permute(2,0,3,1,4).unbind(0)
   v0=torch.matmul(q,k.transpose(-2,-1))/math.sqrt(q.shape[-1])
   v0=v0.masked_fill(mask[None,None],-float('inf'))
   y=torch.matmul(torch.softmax(v0,dim=-1),v)
   z=z+a.o(y.transpose(1,2).reshape(1,T,-1))
   z=z+blk.mlp(blk.ln2(z))
  return self.net.call(self.net.ln(z[0,-1]))
def code(s):
 if s=='PASS':return 35
 if s=='X':return 36
 if s=='XX':return 37
 return (int(s[0])-1)*5+'CDHSN'.index(s[1])
def inputs(q):
 dealer='NESW'.index(q['dealer']);calls=[code(s.replace('NT','N')) for s in q['history']];n=len(calls);seat=(dealer+n)%4
 ns=q['vul'] in ['NS','Both','All'];ew=q['vul'] in ['EW','Both','All']
 hand=np.zeros(52,dtype=np.float32)
 for i,rs in enumerate(q['hand'].split('.')):
  for s in rs:
   if s!='-':hand[i*13+RANKS.index(s)]=1
 assert hand.sum()==13
 c=torch.full((W,),-1,dtype=torch.long);c[:n]=torch.tensor(calls,dtype=torch.long);c[n]=35
 with pimc.systems((model.ID[q['system']],model.ID[q['theirSystem']])):
  d=model.board(model.filled_owner(hand,seat),dealer,ns,ew,c,n+1,torch.full((52,),-1,dtype=torch.long),None,seat)
  b=build(d)
 vals=(b['x'][seat,:n+1].float(),b['prev_ev'][seat,:n+1],b['prev_rel'][seat,:n+1],b['sys'][seat])
 legal=b['legal'][seat,n,:38].numpy()
 return vals,legal
def masked_pick(a,valid):return int(np.argmax(np.where(valid,a,-np.inf)))

# Synthetic fixture from the audited test corpus; no player data or full hidden hand.
example={'hand':'J32.42.Q5.AK9854','dealer':'N','vul':'None','history':['PASS','PASS','PASS','1H','PASS','3C','PASS','3H','PASS'],'system':'gib_bbo','theirSystem':'gib_bbo'}
net=model.load_joint(ROOT/'creole/weights/creole_bid_rl2_s4500.pt')
export=ExportBid(net).eval()
args,leg=inputs(example)
with torch.no_grad():
 orig=net.policy_at(args[0],args[1],args[2],args[3],len(example['history']),False)[:38]
 assert float((export(*args)-orig).abs().max())<0.0001
 torch.onnx.export(export,args,str(ROOT/'creole-bids-fp32.onnx'),opset_version=17,dynamo=False,input_names=['x','events','rel','systems'],output_names=['logits'],dynamic_axes={'x':{0:'sequence'},'events':{0:'sequence'},'rel':{0:'sequence'}},do_constant_folding=True)
onnx.checker.check_model(str(ROOT/'creole-bids-fp32.onnx'))
p=ROOT/'creole-bids-fp32.onnx'; m=onnx.load(p)
new=[];casts=[]
for x in m.graph.initializer:
 a=onnx.numpy_helper.to_array(x)
 if x.data_type==onnx.TensorProto.FLOAT and a.size>=16384:
  n=x.name+'__fp16storage';new.append(onnx.numpy_helper.from_array(a.astype(np.float16),name=n));casts.append(onnx.helper.make_node('Cast',[n],[x.name],name='storage_cast_'+str(len(casts)),to=onnx.TensorProto.FLOAT))
 else:new.append(x)
old=list(m.graph.node);del m.graph.initializer[:];m.graph.initializer.extend(new);del m.graph.node[:];m.graph.node.extend(casts+old)
out=ROOT/'creole-bids-half-storage.onnx';onnx.save(m,out);onnx.checker.check_model(out)
print('converted',len(casts),'size',out.stat().st_size,flush=True)

# Validate the actual generated file against the native policy on 40 synthetic positions.
opts=ort.SessionOptions();opts.intra_op_num_threads=1
sess=ort.InferenceSession(str(out),sess_options=opts,providers=['CPUExecutionProvider'])
rng=random.Random(610241);cards=[(s,r)for s in range(4)for r in RANKS];cases=[example]
for i in range(39):
 c=rng.sample(cards,13);hand='.'.join(''.join(r for rr in RANKS for ss,r in c if ss==s and r==rr)for s in range(4));
 history=['PASS']*(i%4);cases.append(dict(hand=hand,dealer='NESW'[i%4],vul=['None','NS','EW','Both'][i%4],history=history,system='gib_bbo',theirSystem='gib_bbo'))
for q in cases:
 a,legal=inputs(q);feed={k:v.numpy()for k,v in zip(['x','events','rel','systems'],a)}
 with torch.no_grad():expected=net.policy_at(a[0],a[1],a[2],a[3],len(q['history']),False)[:38].numpy()
 actual=sess.run(None,feed)[0]
 assert masked_pick(actual,legal)==masked_pick(expected,legal),q
print('synthetic native parity',len(cases),'/',len(cases))
