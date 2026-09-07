from fastapi import FastAPI,HTTPException
from pydantic import BaseModel
import base64,time
app=FastAPI(title="RESQ-MESH Gateway")
seen=set()
class SosIn(BaseModel):
 message_id:str
 packet_b64:str
@app.get("/health")
def health(): return {"ok":True}
@app.post("/api/v1/sos")
def sos(x:SosIn):
 try:b=base64.b64decode(x.packet_b64,validate=True)
 except Exception:raise HTTPException(400,"invalid base64")
 if len(b)!=24:raise HTTPException(400,"packet must be exactly 24 bytes")
 if b[:2]!=b"RM":raise HTTPException(400,"invalid magic")
 dup=x.message_id in seen;seen.add(x.message_id)
 return {"accepted":True,"duplicate":dup,"message_id":x.message_id,"received_at":int(time.time())}
