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
