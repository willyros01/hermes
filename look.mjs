// Read-only: which TestFlight groups get which FIDUNIO builds.
import crypto from "node:crypto";
const e = process.env, b = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const jwt = () => { const n = Math.floor(Date.now()/1000); const u = b({alg:"ES256",kid:e.ASC_KEY_ID.trim(),typ:"JWT"})+"."+b({iss:e.ASC_ISSUER_ID.trim(),iat:n,exp:n+900,aud:"appstoreconnect-v1"});
  return u+"."+crypto.sign("sha256",Buffer.from(u),{key:e.ASC_KEY_P8,dsaEncoding:"ieee-p1363"}).toString("base64url"); };
const get = async (p) => { const r = await fetch("https://api.appstoreconnect.apple.com"+p,{headers:{Authorization:"Bearer "+jwt()}}); const j = await r.json(); if(!r.ok) return {error:(j.errors||[]).map(x=>x.detail).join("; "),data:[]}; return j; };
const mask = (m) => m ? m.slice(0,3)+"***@"+m.split("@")[1] : "(no email)";
const app = (await get("/v1/apps?filter[bundleId]=io.github.willyros01.fidunio")).data[0];
for (const g of (await get(`/v1/apps/${app.id}/betaGroups?limit=20`)).data) {
  const a = g.attributes; console.log(`GROUP "${a.name}" internal=${a.isInternalGroup} allBuilds=${a.hasAccessToAllBuilds} publicLink=${a.publicLinkEnabled?a.publicLink:"off"}`);
  const t = await get(`/v1/betaGroups/${g.id}/betaTesters?limit=100`);
  console.log("  testers: "+(t.error||t.data.map(x=>mask(x.attributes.email)+" ["+(x.attributes.state||x.attributes.inviteType)+"]").join(", ")||"none"));
  const bs = await get(`/v1/builds?filter[betaGroups]=${g.id}&filter[app]=${app.id}&sort=-uploadedDate&limit=4&include=preReleaseVersion`);
  const v = Object.fromEntries((bs.included||[]).map(x=>[x.id,x.attributes.version]));
  console.log("  builds: "+(bs.error||bs.data.map(x=>v[x.relationships.preReleaseVersion.data?.id]+" ("+x.attributes.version+")").join(", ")||"none"));
}
const last = (await get(`/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=1`)).data[0];
const d = await get(`/v1/builds/${last.id}/buildBetaDetail`);
console.log(`NEWEST build ${last.attributes.version}: internal=${d.data.attributes?.internalBuildState} external=${d.data.attributes?.externalBuildState}`);
for (const s of (await get(`/v1/apps/${app.id}/appStoreVersions?limit=4`)).data) console.log(`STORE ${s.attributes.versionString} ${s.attributes.appStoreState}`);
