/* TEST-ONLY (disposable simulator build, never the source): the simulator test app is built WITHOUT signing, and
 * an unsigned app cannot use the iPhone Keychain (error -34018). The real, signed app keeps the Keychain.
 * Here the call part tries the Keychain first and, only when it refuses, keeps its data in the test app's own
 * settings, so the call checks can run. It reports which one was used (window: FidunioCall getStatus -> keyStore). */
import fs from 'node:fs';
import path from 'node:path';
const file=path.resolve(process.argv[2]||'.','native/fidunio-call/ios/Sources/FidunioCallPlugin/CallStore.swift');
if(!fs.existsSync(file)){console.log('No calls part in this source: nothing to patch');process.exit(0);}
let s=fs.readFileSync(file,'utf8');
const sigs=['static func save(_ account: String, _ data: Data) -> Bool {','static func load(_ account: String) -> Data? {','static func delete(_ account: String) {'];
for(const g of sigs)if(s.split(g).length!==2)throw new Error('CallStore changed; audit the test patch: '+g);
s=s.replace(sigs[0],'static func keychainSave(_ account: String, _ data: Data) -> Bool {')
 .replace(sigs[1],'static func keychainLoad(_ account: String) -> Data? {')
 .replace(sigs[2],'static func keychainDelete(_ account: String) {');
const shim=`
    /* SIMULATOR TEST BUILD ONLY */
    static var usedTestStore = false
    static func save(_ account: String, _ data: Data) -> Bool {
        if keychainSave(account, data) { return true }
        usedTestStore = true
        UserDefaults.standard.set(data, forKey: "fidunio.simtest." + account)
        return true
    }
    static func load(_ account: String) -> Data? {
        if let d = keychainLoad(account) { return d }
        return UserDefaults.standard.data(forKey: "fidunio.simtest." + account)
    }
    static func delete(_ account: String) {
        keychainDelete(account)
        UserDefaults.standard.removeObject(forKey: "fidunio.simtest." + account)
    }
`;
s=s.replace('enum CallStore {','enum CallStore {'+shim);
fs.writeFileSync(file,s);
/* getStatus reports which store was used */
const plug=path.join(path.dirname(file),'FidunioCallPlugin.swift');
let p=fs.readFileSync(plug,'utf8');
const a='"signedIn": CallStore.loadAuth() != nil,';
if(p.split(a).length!==2)throw new Error('FidunioCallPlugin changed; audit the test patch');
p=p.replace(a,a+' "keyStore": CallStore.usedTestStore ? "test settings (unsigned simulator app)" : "Keychain",');
fs.writeFileSync(plug,p);
console.log('PASS: simulator-only call store fallback installed (Keychain first)');
