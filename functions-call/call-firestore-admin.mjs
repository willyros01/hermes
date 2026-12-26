/* Firestore access for FIDUNIO calls (server side only). */
export function createCallFirestoreRepo({db,FieldValue}){
  return Object.freeze({
    async getCall(id){const s=await db.doc(`calls/${id}`).get();return s.exists?s.data():null;},
    async getConversation(id){const s=await db.doc(`conversations/${id}`).get();return s.exists?s.data():null;},
    async isBlocked(uid,otherUid){const s=await db.doc(`users/${uid}/blocks/${otherUid}`).get();return s.exists;},
    async isActiveUser(uid){const s=await db.doc(`users/${uid}`).get();if(!s.exists)return false;const u=s.data()||{};return u.active!==false&&!["suspended","deactivated","expired"].includes(String(u.status||"active"));},
    async getDisplayName(uid){const s=await db.doc(`users/${uid}`).get();return s.exists?String(s.data()?.displayName||""):"";},
    async listCallDevices(uid){
      const snap=await db.collection(`users/${uid}/callDevices`).where("enabled","==",true).get();
      return snap.docs.map(d=>({installationId:d.id,...d.data()})).filter(d=>d.uid===uid);
    },
    async removeCallDevice(uid,installationId){if(installationId)await db.doc(`users/${uid}/callDevices/${installationId}`).delete();},
    async listOpenCallsFor(uid){
      const s=await db.collection("calls").where("memberUids","array-contains",uid).where("state","in",["ringing","active"]).limit(20).get();
      return s.docs.map(d=>({id:d.id,call:d.data()}));
    },
    /* End a call once, only if it is still in the state we expect (never overwrite a newer state). */
    async endCall(id,reason,{expect}={}){
      const ref=db.doc(`calls/${id}`);
      return db.runTransaction(async t=>{
        const s=await t.get(ref);if(!s.exists)return false;
        const c=s.data();
        if(c.state==="ended"||(expect&&c.state!==expect))return false;
        const parts={...(c.parts||{})};
        for(const [uid,p] of Object.entries(parts)){if(p==="ringing")parts[uid]=reason==="missed"||reason==="old-version"?"missed":"left";else if(p==="joined")parts[uid]="left";}
        t.update(ref,{state:"ended",endReason:reason,parts,endedAt:FieldValue.serverTimestamp(),serverUpdatedAt:FieldValue.serverTimestamp()});
        return true;
      });
    },
    async markNotified(id,fields){await db.doc(`calls/${id}`).update({...fields,notifiedAt:FieldValue.serverTimestamp()});}
  });
}
