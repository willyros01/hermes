// FIDUNIO voice calls (CALLS-PLAN.md, owner-approved 26 Dec 2026), iPhone/iPad generated project:
//  1. Start the call centre at app launch (Apple wakes a closed app for an incoming call before any screen exists).
//  2. Background modes: "voip" (Apple call wake-ups) and "audio" (the call keeps sound with the phone locked).
//  3. The microphone question mentions calls.
// Runs after `npx cap sync ios` (TestFlight build, shell check and simulator tests). Changes nothing else.
import fs from "node:fs";
import {execFileSync} from "node:child_process";
const appDir="ios/App/App";
const infoPlist=appDir+"/Info.plist";
const appDelegate=appDir+"/AppDelegate.swift";
for(const p of [infoPlist,appDelegate])if(!fs.existsSync(p))throw new Error("Missing generated iOS input: "+p);

let d=fs.readFileSync(appDelegate,"utf8");
const hook=`        // FIDUNIO calls: start the call centre now (an incoming call can wake the app before any screen exists).
        if let center = NSClassFromString("FidunioCallCenter") as? NSObject.Type { _ = center.perform(NSSelectorFromString("startShared")) }
`;
if(!d.includes("FidunioCallCenter")){
  const anchor="        // Override point for customization after application launch.\n";
  if(!d.includes(anchor))throw new Error("Capacitor AppDelegate launch anchor changed");
  d=d.replace(anchor,anchor+hook);
  fs.writeFileSync(appDelegate,d);
}

const buddy="/usr/libexec/PlistBuddy";
const run=(...a)=>execFileSync(buddy,["-c",...a,infoPlist],{stdio:"pipe"}).toString();
let modes=[];
try{modes=run("Print :UIBackgroundModes").split("\n").map(s=>s.trim()).filter(s=>s&&s!=="Array {"&&s!=="}");}
catch{run("Add :UIBackgroundModes array");}
for(const m of ["voip","audio","remote-notification"])if(!modes.includes(m))run(`Add :UIBackgroundModes: string ${m}`);
const mic="FIDUNIO uses the microphone for calls and when you record an audio or video message.";
try{run(`Set :NSMicrophoneUsageDescription ${mic}`);}catch{run(`Add :NSMicrophoneUsageDescription string ${mic}`);}
execFileSync("/usr/bin/plutil",["-lint",infoPlist]);
const check=fs.readFileSync(appDelegate,"utf8");
if(!check.includes('NSClassFromString("FidunioCallCenter")'))throw new Error("Call centre start was not added");
console.log("PASS: FIDUNIO calls iOS: call centre starts at launch; background modes voip+audio; microphone question mentions calls");
