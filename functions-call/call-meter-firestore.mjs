/* Firestore storage for the FIDUNIO relay meter (server side only; the database rules give apps no access).
 *   relayMeterDays/{YYYY-MM-DD}: {bytes}        worst-case relay bytes booked on that day (UTC)
 *   relayPasses/{passId}: {uid, callId, issuedAtMs, day, memberCount, bookedBytes, settled} */
export function createMeterFirestoreStore({db,FieldValue}){
  return Object.freeze({
    async reserve({pass,days,limit}){
      return db.runTransaction(async t=>{
        const snaps=await t.getAll(...days.map(d=>db.doc(`relayMeterDays/${d}`)));
        const used=snaps.reduce((n,s)=>n+(s.exists?Number(s.data()?.bytes)||0:0),0);
        if(used+pass.bookedBytes>limit)return{ok:false,used};
        t.set(db.doc(`relayPasses/${pass.id}`),{...pass,createdAt:FieldValue.serverTimestamp()});
        t.set(db.doc(`relayMeterDays/${pass.day}`),{bytes:FieldValue.increment(pass.bookedBytes),updatedAt:FieldValue.serverTimestamp()},{merge:true});
        return{ok:true,used:used+pass.bookedBytes};
      });
    },
    async linkUnclaimed({uid,callId,sinceMs}){
      const q=await db.collection("relayPasses").where("uid","==",uid).where("callId","==","").limit(20).get();
      let n=0;
      for(const d of q.docs){
        if(Number(d.data()?.issuedAtMs)<sinceMs)continue;
        const ok=await db.runTransaction(async t=>{
          const s=await t.get(d.ref);
          if(!s.exists||s.data().callId!==""||s.data().settled)return false;
          t.update(d.ref,{callId});return true;
        });
        if(ok)n++;
      }
      return n;
    },
    async settleCall({callId,bytesFor}){
      const q=await db.collection("relayPasses").where("callId","==",callId).limit(20).get();
      let n=0;
      for(const d of q.docs){
        const ok=await db.runTransaction(async t=>{
          const s=await t.get(d.ref);
          if(!s.exists)return false;
          const p=s.data();
          if(p.settled)return false;
          const real=Math.max(0,Math.ceil(bytesFor(p)));
          t.update(d.ref,{settled:true,bookedBytes:real,settledAt:FieldValue.serverTimestamp()});
          t.set(db.doc(`relayMeterDays/${p.day}`),{bytes:FieldValue.increment(real-Number(p.bookedBytes||0)),updatedAt:FieldValue.serverTimestamp()},{merge:true});
          return true;
        });
        if(ok)n++;
      }
      return n;
    }
  });
}
