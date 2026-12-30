import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
function native() {
  const sent=[];
  const window={ReactNativeWebView:{postMessage:data=>sent.push(JSON.parse(data))}};
  runInNewContext(readFileSync("mobile/bridge.js","utf8"), {
    window, setTimeout, clearTimeout, document:{body:{}},
    MutationObserver:class { observe() {} }
  });
  return {window,sent};
}
test("mobile pickup requests GPS only on demand and clears callbacks",()=>{
  const {window,sent}=native();
  assert.equal(sent.length,0);
  for (const coords of [null,{latitude:30,longitude:77}]) {
    let response;
    window.deviceGPS.getCurrentPosition(p=>response=p.coords,()=>response=null);
    assert.equal(sent.pop().type,"gps");
    window.resolveGPS(coords);
    assert.equal(response,coords);
    assert.equal(window.resolveGPS,undefined);
  }
});
test("mobile booking bridge sends receipt summaries without credentials, OTP or coordinates",()=>{
  const {window,sent}=native();
  const job={id:1,service:2,location:0,vehicle:"Car",created:100,time:150,
    state:"requested",offer:{name:"Garage",total:300,point:[1,1]},point:[2,2],code:"123456"};
  const result={user:{role:"customer",email:"demo@example.test"},jobs:[job]};
  window.onAccountRide("book",undefined,result);
  assert.deepEqual(sent[0],{type:"ride",payload:{op:"approve",exp:100,departed:100,arrival:60150,
    service:2,location:0,vehicle:"Car",extra:0,credit:0,state:"requested",offer:{name:"Garage",total:300}}});
  job.state="completed";
  window.onAccountRide("transition",1,result);
  assert.equal(sent[1].payload.op,"finish");
  job.state="cancelled";
  window.onAccountRide("transition",1,result);
  assert.equal(sent[2].payload.op,"leave");
  window.onAccountRide("state",1,result);
  result.user.role="provider";
  window.onAccountRide("book",1,result);
  assert.equal(sent.length,3);
});

test("Android accepts origin-only and full V6 WebView messages and rejects unrelated sources", async () => {
  const { acceptsShell } = await import("../../mobile/origin.js");
  const origin = "https://fuelsos-v6-demo.vercel.app";
  for (const url of [origin, origin + "/", "about:blank"]) assert.equal(acceptsShell(url), true);
  for (const url of [undefined, "", "null", origin + ".example.org", origin + "/unexpected", "http://fuelsos-v6-demo.vercel.app"]) {
    assert.equal(acceptsShell(url), false);
  }
});

test("Android intro stays dismissed until a new JS runtime starts", async () => {
  const launch = await import("../../mobile/launch.js?running");
  assert.equal(launch.shouldShowIntro(false), true);
  launch.markIntroShown(false);
  for (let i = 0; i < 3; i++) assert.equal(launch.shouldShowIntro(false), false);
  const fresh = await import("../../mobile/launch.js?restarted");
  assert.equal(fresh.shouldShowIntro(false), true);
  const shell = readFileSync("mobile/Website.js", "utf8");
  assert.doesNotMatch(shell, /setOpening\(true\)/);
  assert.match(shell, /useState\(web \|\| !opening\)/);
});

test("Expo preview remembers the intro across reloads within a tab", async t => {
  const storage = new Map();
  const sessionStorage = {
    getItem: key => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
  };
  const previous = globalThis.window;
  t.after(() => {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  });
  globalThis.window = { sessionStorage };
  const first = await import("../../mobile/launch.js?preview");
  assert.equal(first.shouldShowIntro(true), true);
  first.markIntroShown(true);
  const reload = await import("../../mobile/launch.js?reload");
  assert.equal(reload.shouldShowIntro(true), false);
  storage.clear();
  assert.equal(reload.shouldShowIntro(true), true);
});
