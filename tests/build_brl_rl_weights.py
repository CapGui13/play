#!/usr/bin/env python3
"""SPDX-License-Identifier: Apache-2.0
Static BRL-RL conversion for PLAY-beta build, never unpickles or imports model code.
Source: harukaki/brl fdd958ff8adcb44844d70ea2e233bed18d5a7b70 / model-pretrained-rl.pkl.
"""
import hashlib,json,math,pickletools,struct,sys
from pathlib import Path
SOURCE_SHA='066bbdc4205bc35900da49bf51a8118d61653b937bd9c614f6e41158d7136d1c'
SOURCE_BLOB='7a92d573a455c557d9f3accb3f93d746b5d19967'
OUTPUT_SHA='2c470d9332c0a3949ff3dab5f5c658abc2caf3458e8a25129a124fbabfc55451'
OUTPUT_BLOB='8892aea567155e0d5d71a9970bea899577811dc9'
SIGNATURE_SHA='3a431f17afc7d36da12645a6c54499ac6f555d144674b7f40225d93761c19ba8'
SIZE=14725276
NAME=f'rl-{OUTPUT_SHA}.bin'
TENSORS={70:4096,109:1966080,151:4096,187:4194304,229:4096,265:4194304,307:4096,343:4194304,385:152,421:155648,463:4,499:4096}
PAIRS=[(70,109),(151,187),(229,265),(307,343),(385,421),(463,499)]
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def verify_output(b):
 if len(b)!=SIZE or sha(b)!=OUTPUT_SHA or blob(b)!=OUTPUT_BLOB:raise ValueError('BRL-RL converted bytes do not match approved artifact')
def convert(raw):
 if len(raw)!=14726292 or sha(raw)!=SOURCE_SHA or blob(raw)!=SOURCE_BLOB:raise ValueError('BRL-RL source integrity error')
 ops=list(pickletools.genops(raw))
 if len(ops)!=519 or ops[-1][0].name!='STOP' or ops[-1][2]!=len(raw)-1:raise ValueError('Unexpected pickle token layout')
 signature=[];arrays={}
 for i,(op,a,pos) in enumerate(ops):
  if i in TENSORS:
   if op.name not in ('BINBYTES','SHORT_BINBYTES') or not isinstance(a,bytes) or len(a)!=TENSORS[i]:raise ValueError('Unexpected tensor layout')
   if not all(math.isfinite(x[0]) for x in struct.iter_unpack('<f',a)):raise ValueError('Nonfinite parameter')
   arrays[i]=a;arg=['tensor',len(a)]
  else:arg=['bytes',a.hex()] if isinstance(a,bytes) else a
  signature.append([op.name,arg,pos])
 if sha(json.dumps(signature,separators=(',',':'),ensure_ascii=True).encode())!=SIGNATURE_SHA:raise ValueError('Unexpected nonparameter pickle instruction layout')
 b=b''.join(arrays[w]+arrays[z] for z,w in PAIRS);verify_output(b);return b
if __name__=='__main__':
 if len(sys.argv)==3 and sys.argv[1]=='--verify':
  p=Path(sys.argv[2]);verify_output(p.read_bytes());print(f'verified {p.name} {OUTPUT_SHA}')
 elif len(sys.argv)==3:
  p=Path(sys.argv[2]);p.parent.mkdir(parents=True,exist_ok=True)
  b=convert(Path(sys.argv[1]).read_bytes());p.write_bytes(b);print(f'verified conversion, {len(b)} bytes, SHA256 {OUTPUT_SHA}')
 else:raise SystemExit('usage: script.py input.pkl output.bin | --verify output.bin')
