import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import assert from 'node:assert/strict';
import {test} from 'node:test';
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const section=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const auth=section('// Authentication controls share one state;','async function consoleSignOut()');
const sso=section('const REDIRECT_URI =','// ---------- portal avatar').replace('location.assign(url.href)','window.assignedProvider=url.href');
const consoleEntry=section('const consoleRequested =','async function afterLogin()');
const bootstrap=html.slice(html.lastIndexOf('(async () => {'),html.lastIndexOf('</script>')).trim();
function fixture(url='https://hub.test/'){
 const dom=new JSDOM(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,''),{url,runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window; Object.defineProperty(w,'crypto',{value:webcrypto});
 w.eval(`var authClient={isAuthenticated:async()=>false,logout:async()=>{window.loggedOut=true}}, anonBackend, backend;
 var $=id=>document.getElementById(id);var opt=x=>x?.length?x[0]:null;var esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 var II_URL='https://identity.ic0.app',CANONICAL_ORIGIN='',IC_HOST='https://icp0.io',BACKEND_CANISTER_ID='aaaaa-aa',idlFactory={};
 function setStatus(id,cls,msg){$(id).className='status '+cls;$(id).textContent=msg}
 function showPortal(){window.portalOpened=true}
 function oidcPending(){return false}function oidcParamsFromHash(){return null}
 async function loadLibs(){}async function loadPortalLogo(){}async function afterLogin(){window.consoleOpened=true}
 async function ssoResume(){window.resumed=true;return false}
 var HttpAgent={create:async()=>({})},Actor={createActor:()=>anonBackend},AuthClient={create:async()=>authClient};
 `+section('async function handoffCall(', 'let handoffBusy')+auth+sso+section('// Only renew a session issued','async function ssoResume(')+section('let otAdminRevision','async function refreshSsoAdmin(')+consoleEntry.replace("const consoleRequested", "var consoleRequested"));
 w.kebabHub={suiteCookie:{clear(){},domainFor(){return '';},read(){return '';}}};
 w.anonBackend={listSsoProvidersPublic:async()=>[{id:1n,name:'Company Okta'}],getSetup:async()=>({setupDone:true,orgName:'Example'})};
 w.eval('loginSettle()');return{w,dom};
}
test('SSO callback waits for server verification; no success animation delay',async()=>{
 const {w,dom}=fixture('https://hub.test/?code=one-use&state=match');
 w.sessionStorage.setItem('uh-pkce',JSON.stringify({id:1,state:'match',verifier:'v'.repeat(96)}));
 let finish;w.anonBackend.ssoExchange=()=>new Promise(r=>finish=r);
 const running=w.ssoHandleRedirect();
 assert.equal(w.portalOpened,undefined);assert.match(w.document.getElementById('authProgress').textContent,/Verifying/);
 assert.equal(w.document.getElementById('loginBtn').disabled,true);
 finish({ok:true,token:'test-session',email:'me@example.test',displayName:'Me'});
 assert.equal(await running,true);assert.equal(w.portalOpened,true);assert.equal(w.location.search,'');
 dom.window.close();
});
test('bad state, corrupt storage and provider cancellation recover without exchanging a code',async()=>{
 for(const variant of ['state','storage','cancel']){
  const {w,dom}=fixture('https://hub.test/?'+(variant==='cancel'?'error=access_denied':'code=x')+'&state=match');
  w.sessionStorage.setItem('uh-pkce',variant==='storage'?'{broken':JSON.stringify({id:1,state:variant==='state'?'wrong':'match',verifier:'v'.repeat(96)}));
  w.anonBackend.ssoExchange=()=>{throw new Error('must not exchange')};
  assert.equal(await w.ssoHandleRedirect(),false);assert.equal(w.portalOpened,undefined);assert.equal(w.document.getElementById('loginBtn').disabled,false);assert.ok(w.document.getElementById('loginStatus').textContent.length>20);
  dom.window.close();
 }
});
test('a successful provider return reaches the verified workspace with passkey storage and sign-in discovery unavailable', async () => {
 const {w, dom} = fixture('https://hub.test/?code=once&state=match');
 const calls = [];
 w.sessionStorage.setItem('uh-pkce', JSON.stringify({id:1, state:'match', verifier:'v'.repeat(96)}));
 w.AuthClient.create = async () => { calls.push('passkey'); throw Error('offline'); };
 w.anonBackend.listSsoProvidersPublic = async () => { calls.push('providers'); throw Error('offline'); };
 w.anonBackend.ssoExchange = async () => { calls.push('exchange'); return {ok:true, token:'company-session', email:'me@example.test', displayName:'Me'}; };
 try {
  await w.eval(bootstrap);
  assert.deepEqual(calls, ['exchange']);
  assert.equal(w.portalOpened, true);
  assert.equal(w.localStorage.getItem('uh-sso-token'), 'company-session');
  assert.equal(w.sessionStorage.getItem('uh-pkce'), null);
  assert.equal(w.location.search, '');
 } finally { dom.window.close(); }
});
test('a returning tool jump checks its session before preparing sign-in, and an expired session can choose another method', async () => {
 for (const valid of [true, false]) {
  const {w, dom} = fixture('https://hub.test/?jump=7');
  const calls = [];
  w.localStorage.setItem('uh-sso-token', 'session');
  w.eval(section('async function ssoResume(', '// ---------- branding'));
  w.anonBackend.ssoWhoami = async token => { assert.equal(token, 'session'); calls.push('whoami'); return valid ? [{active:true}] : []; };
  w.anonBackend.getSetup = async () => { calls.push('setup'); return {setupDone:true}; };
  w.anonBackend.listSsoProvidersPublic = async () => { calls.push('providers'); return []; };
  w.AuthClient.create = async () => { calls.push('passkey'); return w.authClient; };
  try {
   await w.eval(bootstrap);
   assert.equal(calls[0], 'whoami');
   assert.equal(calls.filter(call => call === 'whoami').length, 1);
   assert.equal(w.sessionStorage.getItem('uh-jump'), '7');
   if (valid) {
    assert.deepEqual(calls, ['whoami']);
    assert.equal(w.portalOpened, true);
   } else {
    assert.equal(w.localStorage.getItem('uh-sso-token'), null);
    assert.equal(w.portalOpened, undefined);
    assert.ok(calls.includes('setup') && calls.includes('providers') && calls.includes('passkey'));
    assert.equal(w.document.getElementById('loginBtn').disabled, false);
   }
  } finally { dom.window.close(); }
 }
});
test('a failed callback consumes its one-time state once and restores the available sign-in methods', async () => {
 const {w, dom} = fixture('https://hub.test/?code=once&state=match');
 w.sessionStorage.setItem('uh-pkce', JSON.stringify({id:1, state:'match', verifier:'v'.repeat(96)}));
 let exchanges = 0;
 w.anonBackend.ssoExchange = async () => { exchanges++; return {ok:false, detail:'Please choose your account again.'}; };
 try {
  await w.eval(bootstrap);
  assert.equal(exchanges, 1);
  assert.equal(w.portalOpened, undefined);
  assert.equal(w.resumed, undefined);
  assert.equal(w.document.getElementById('loginBtn').disabled, false);
  assert.equal(w.document.querySelector('#ssoButtons button').disabled, false);
  assert.match(w.document.getElementById('loginStatus').textContent, /choose your account/);
 } finally { dom.window.close(); }
});
test('a slow provider lookup leaves passkey available and a slow passkey store leaves a ready company provider available', async () => {
 for (const slow of ['providers','passkey']) {
  const {w,dom}=fixture();
  let release;
  const client=w.authClient;
  w.authClient=null;
  if (slow==='providers') {
   w.AuthClient.create=async()=>client;
   w.anonBackend.listSsoProvidersPublic=()=>new Promise(resolve=>{release=()=>resolve([]);});
  } else {
   w.AuthClient.create=()=>new Promise(resolve=>{release=()=>resolve(client);});
  }
  try {
   const boot=w.eval(bootstrap); await new Promise(resolve=>setImmediate(resolve));
   const control=slow==='providers'?w.document.getElementById('loginBtn'):w.document.querySelector('#ssoButtons button');
   assert.ok(control); assert.equal(control.disabled,false);
   release(); await boot; await new Promise(resolve=>setImmediate(resolve));
  } finally {dom.window.close();}
 }
});
test('timed-out provider verification and warm session checks do not apply late responses', async () => {
 for(const callback of [true,false]) {
  const {w,dom}=fixture(callback?'https://hub.test/?code=once&state=match':'https://hub.test/?jump=3');
  let resolveCall;
  w.setTimeout=fn=>setTimeout(fn,2); w.clearTimeout=clearTimeout;
  try {
   if(callback){
    w.sessionStorage.setItem('uh-pkce',JSON.stringify({id:1,state:'match',verifier:'v'.repeat(96)}));
    w.anonBackend.ssoExchange=()=>new Promise(r=>{resolveCall=r;});
    assert.equal(await w.ssoHandleRedirect(),false);
    resolveCall({ok:true,token:'expired-attempt',email:'sample@example.test',displayName:'Sample'});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(w.localStorage.getItem('uh-sso-token'),null);
   }else{
    w.localStorage.setItem('uh-sso-token','retained');
    w.anonBackend.ssoWhoami=()=>new Promise(r=>{resolveCall=r;});
    w.handoffRetry=null;
    w.handoffScreen=(message,failed)=>{assert.ok(failed);w.recovery=message;};
    w.eval(section('async function ssoResume(', '// ---------- branding'));
    assert.equal(await w.ssoResume(true),true);
    assert.equal(typeof w.handoffRetry,'function');assert.match(w.recovery,/try again/i);
    resolveCall([]); await new Promise(resolve=>setImmediate(resolve));
    assert.equal(w.localStorage.getItem('uh-sso-token'),'retained');
   }
   assert.equal(w.portalOpened,undefined);
  }finally{dom.window.close();}
 }
});
test('a freshly verified company session replaces an old cookie; a session change during issuance discards the result', async () => {
 for(const changed of [false,true]){
  const {w,dom}=fixture();let cookie='previous',issue;
  w.kebabHub={suiteCookie:{read:()=>cookie,clear:()=>{cookie='';},write:value=>{cookie=value;},domainFor:()=> 'example.test'}};
  w.pActor=()=>w.anonBackend;w.pTok=()=>w.localStorage.getItem('uh-sso-token');
  w.localStorage.setItem('uh-sso-token','current');
  w.anonBackend.mintSuiteLogin=token=>{assert.equal(token,'current');return new Promise(r=>{issue=r;});};
  try{
   const ready=w.ensureSuiteLogin(true);await new Promise(resolve=>setImmediate(resolve));assert.equal(cookie,'');
   if(changed)w.localStorage.setItem('uh-sso-token','next');
   issue({ok:true,token:'replacement',expiresAt:BigInt(Date.now()+3600000)*1000000n});await ready;
   assert.equal(cookie,changed?'':'replacement');
  }finally{dom.window.close();}
 }
});
test('sign-out retries the original credentials, leaves another tab’s new account intact, and clears the cookie before Hub startup', async () => {
 const {w,dom}=fixture('https://hub.test/?signout=1');
 const log=[];let deny=true,current='original';
 w.localStorage.setItem('uh-sso-token','previous');
 w.kebabHub.suiteCookie.clear=()=>{log.push('clear');};
 w.loadLibs=async()=>{log.push('init');};
 w.AuthClient.create=async()=>{const key=current;return {isAuthenticated:async()=>true,getIdentity:()=>({getPrincipal:()=>({toText:()=>key})}),logout:async()=>{log.push('logout:'+key);}};};
 w.anonBackend.ssoLogout=async token=>{log.push('sso:'+token);if(deny)throw Error('offline');return true;};
 const publicApi=w.anonBackend;
 w.Actor.createActor=(_idl,{agent})=>agent.identity?{revokeSuiteLogin:async token=>{assert.equal(token,'');log.push('passkey:'+agent.identity.getPrincipal().toText());current='new';return true;}}:publicApi;
 w.HttpAgent.create=async args=>args;
 try{
  await w.eval(bootstrap);
  assert.deepEqual(log,['clear','init','sso:previous']);
  assert.equal(w.localStorage.getItem('uh-sso-token'),null);
  assert.equal(w.sessionStorage.getItem('ks-signout'),'1');
  assert.equal(w.document.getElementById('loginBtn').disabled,true);
  assert.equal(w.document.getElementById('loginRetry').classList.contains('hidden'),false);
  w.localStorage.setItem('uh-sso-token','new');
  deny=false;await w.eval(bootstrap);
  assert.deepEqual(log,['clear','init','sso:previous','init','sso:previous','passkey:original']);
  assert.equal(w.localStorage.getItem('uh-sso-token'),'new');
  assert.equal(w.sessionStorage.getItem('ks-signout'),null);
  assert.equal(w.sessionStorage.getItem('ks-signout-sso'),null);
 }finally{dom.window.close();}
});
test('all provider controls lock together and failed exchange can be retried',async()=>{
 const {w,dom}=fixture('https://hub.test/?code=x&state=match');await w.renderSsoButtons();w.loginWait();
 assert.ok([...w.document.querySelectorAll('#ssoButtons button,#loginBtn')].every(b=>b.disabled));
 w.sessionStorage.setItem('uh-pkce',JSON.stringify({id:1,state:'match',verifier:'v'.repeat(96)}));w.anonBackend.ssoExchange=async()=>({ok:false,detail:'Sign-in refused'});
 assert.equal(await w.ssoHandleRedirect(),false);assert.ok([...w.document.querySelectorAll('#ssoButtons button,#loginBtn')].every(b=>!b.disabled));
 dom.window.close();
});
test('signout takes precedence over resuming a stored SSO session',async()=>{
 const {w,dom}=fixture('https://hub.test/?jump=7&signout=1');w.localStorage.setItem('uh-sso-token','old-session');w.anonBackend.ssoLogout=async()=>true;
 await w.eval(bootstrap);assert.equal(w.loggedOut,true);assert.equal(w.resumed,undefined);assert.equal(w.localStorage.getItem('uh-sso-token'),null);assert.equal(w.sessionStorage.getItem('uh-jump'),null);
 dom.window.close();
});
test('an expired original delegation allows explicit fresh sign-in without signing out the replacement', async () => {
 for(const replacement of ['', 'new-passkey']){
  const {w,dom}=fixture('https://hub.test/?signout=1');
  w.sessionStorage.setItem('ks-signout','1');w.sessionStorage.setItem('ks-signout-sso','');
  w.sessionStorage.setItem('ks-signout-key','previous-passkey');w.sessionStorage.setItem('ks-signout-cookie-cleared','1');
  w.localStorage.setItem('uh-sso-token','new-company');
  let revoked=0,loggedOut=0;
  w.AuthClient.create=async()=>({isAuthenticated:async()=>!!replacement,getIdentity:()=>({getPrincipal:()=>({toText:()=>replacement})}),logout:async()=>{loggedOut++;}});
  w.anonBackend.revokeSuiteLogin=async()=>{revoked++;return true;};
  try{
   await w.eval(bootstrap);
   assert.equal(w.sessionStorage.getItem('ks-signout'),'1');
   assert.match(w.document.getElementById('loginStatus').textContent,/could not confirm revocation/);
   const button=w.document.getElementById('loginRetry');assert.match(button.textContent,/Continue to sign-in/);button.click();await new Promise(resolve=>setImmediate(resolve));
   assert.equal(w.sessionStorage.getItem('ks-signout'),null);
   assert.equal(w.localStorage.getItem('uh-sso-token'),'new-company');
   assert.equal(w.document.getElementById('loginBtn').disabled,false);
   assert.equal(revoked,0);assert.equal(loggedOut,0);
  }finally{dom.window.close();}
 }
});
test('Okta initiated login retains both the provider and the app jump',async()=>{
 const {w,dom}=fixture('https://hub.test/?jump=7&ssostart=1');w.ssoStart=async id=>{w.startedProvider=id};
 await w.eval(bootstrap);assert.equal(w.startedProvider,1);assert.equal(w.sessionStorage.getItem('uh-jump'),'7');assert.equal(w.location.search,'');
 dom.window.close();
});
test('a failed startup retains signout intent for the reload',async()=>{
 const {w,dom}=fixture('https://hub.test/?signout=1');
 w.localStorage.setItem('uh-sso-token','old-session'); w.anonBackend.ssoLogout=async()=>true;
 w.loadLibs=async()=>{throw new Error('temporary network failure')};
 await w.eval(bootstrap);
 assert.equal(w.location.search,'');assert.equal(w.sessionStorage.getItem('ks-signout'),'1');assert.equal(w.resumed,undefined);
 w.loadLibs=async()=>{};await w.eval(bootstrap);
 assert.equal(w.loggedOut,true);assert.equal(w.localStorage.getItem('uh-sso-token'),null);assert.equal(w.resumed,undefined);
 dom.window.close();
});

test('TV startup never resumes an Owner login or SSO session',async()=>{
 const {w,dom}=fixture('https://hub.test/#/tv');
 w.localStorage.setItem('uh-sso-token','private-owner-session');
 w.AuthClient.create=()=>{throw Error('must not open AuthClient')};
 w.HttpAgent.create=async options=>{assert.equal(options.identity,undefined);return {anonymous:true}};
 let opened=false;w.KebabDisplays={createTV:(root,api)=>{opened=true;assert.equal(root.id,'tv');assert.equal(api,w.anonBackend)}};
 await w.eval(bootstrap);assert.equal(opened,true);assert.equal(w.resumed,undefined);assert.equal(w.localStorage.getItem('uh-sso-token'),'private-owner-session');assert.equal(w.document.documentElement.dataset.surface,'display');
 dom.window.close();
});

test('explicit Hub console entry cannot resume into the employee menu',async()=>{
 for(const authenticated of [false,true]){const {w,dom}=fixture('https://hub.test/?console=1#/home');w.authClient.isAuthenticated=async()=>authenticated;w.localStorage.setItem('uh-sso-token','company-session');w.anonBackend.ssoWhoami=async()=>[{active:true,email:'owner@example.test'}];
 try{await w.eval(bootstrap);assert.equal(w.resumed,undefined);assert.equal(w.portalOpened,undefined);assert.equal(w.document.getElementById('ssoButtons').hidden,true);assert.match(w.document.getElementById('loginRole').textContent,/requires a passkey/);assert.equal(w.consoleOpened,authenticated?true:undefined);assert.equal(w.localStorage.getItem('uh-sso-token'),'company-session');assert.equal(w.location.search,'');}finally{dom.window.close()}}
});
test('app handoff takes precedence over an earlier console-entry request',async()=>{
 const {w,dom}=fixture('https://hub.test/?jump=7');w.sessionStorage.setItem('ks-console-entry','1');w.ssoResume=async()=>{w.resumed=true;return true};try{await w.eval(bootstrap);assert.equal(w.resumed,true);assert.equal(w.consoleOpened,undefined);assert.equal(w.document.getElementById('ssoButtons').hidden,false)}finally{dom.window.close()}
});

test('console uses the matching authorized passkey; mismatched accounts and ordinary members stay out',async()=>{
 for(const scenario of ['matching owner','different account','ordinary member']){
  const {w,dom}=fixture('https://hub.test/?console=1#/home');w.sessionStorage.setItem('ks-console-entry','1');w.localStorage.setItem('uh-sso-token','company');
  w.anonBackend.ssoWhoami=async()=>[{email:'owner@example.test',active:true}];
  w.authClient.isAuthenticated=async()=>true;w.authClient.getIdentity=()=>({getPrincipal:()=>({toText:()=> 'test-passkey'})});
  let adminChecks=0;const api={myAccess:async()=>({email:[scenario==='different account'?'someone@example.test':'owner@example.test']}),amIAdmin:async()=>{adminChecks++;return scenario!=='ordinary member'},myRole:async()=> 'owner'};w.Actor.createActor=()=>api;
  w.eval(`async function loadYou(){} async function mountConsoleTopbar(){}function checkVersions(){}async function refreshConns(){}function applyRoute(){return false}function go(){window.openedConsole=true}`+section('const consoleRequested =','(async () => {'));
  try{await w.prepareConsoleEntry();assert.equal(w.openedConsole,scenario==='matching owner'?true:undefined);assert.equal(w.portalOpened,undefined);if(scenario==='different account'){assert.equal(adminChecks,0);assert.equal(w.loggedOut,true);assert.match(w.document.getElementById('loginStatus').textContent,/owner@example.test/)}if(scenario==='ordinary member')assert.match(w.document.getElementById('loginStatus').textContent,/no Hub console access/);if(scenario==='matching owner')assert.equal(w.sessionStorage.getItem('ks-console-entry'),null);}finally{dom.window.close()}
 }
});

function openTeamFixture(url = "https://hub.test/") {
  const f = fixture(url), w = f.w;
  const state = {principal:"hub-test-principal", provider:"team-backend", enabled:true, revision:3n, permitted:false, links:[], calls:[]};
  const principal = {toText:()=>state.principal};
  const provider = {toText:()=>state.provider};
  w.TextEncoder = TextEncoder;
  w.eval("var portalMode='sso',portalPoller=null; function ensureSuiteLogin(){}");
  w.authClient = {isAuthenticated:async()=>true,getIdentity:()=>({getPrincipal:()=>principal})};
  const result = () => ({ok:true,token:"a".repeat(60)+state.calls.length,email:"employee@example.test",displayName:"Casey"});
  const api = {
    openTeamAuthConfig:async()=>({enabled:state.enabled,provider:[provider],revision:state.revision}),
    openTeamAuthLinks:async()=>state.links,
    setOpenTeamAuthConfig:async(...args)=>{state.calls.push(["config",...args]);state.enabled=args[1];return {ok:true};},
    approveOpenTeamLink:async(memberId,pid,revision)=>{state.calls.push(["approve",memberId,pid,revision]);if(revision!==state.revision)return {ok:false,detail:"Directory changed. Reload."};state.links=[{memberId,pid,linked:false}];return {ok:true};},
    revokeOpenTeamLink:async(memberId,revision)=>{state.calls.push(["revoke",memberId,revision]);if(revision!==state.revision)return {ok:false,detail:"Directory changed. Reload."};state.links=[];return {ok:true};},
    listSsoProvidersPublic:async()=>[{id:2n,kind:"okta",name:"Example Okta",authUrl:"https://example.test/authorize",clientId:"client"},{id:3n,kind:"google",name:"Other",authUrl:"https://other.test/authorize",clientId:"other"}],
    signInOpenTeam:async()=>{state.calls.push(["sign",state.principal]);return state.permitted ? result() : {ok:false,needsLink:true,detail:"This passkey has no member link yet."};},
    linkOpenTeam:async(...args)=>{state.calls.push(["link",...args]);state.permitted=true;return result();},
    ssoExchange:async()=>({ok:true,token:"temporary-company-proof",email:"employee@example.test",displayName:"Casey"}),
    ssoLogout:async(token)=>{state.calls.push(["logout",token]);return true;},
  };
  w._role="owner";w.confirm=()=>true;
  w.HttpAgent.create=async options=>options;
  w.Actor={createActor:()=>api,canisterIdOf:()=>({constructor:{fromText:id=>({toText:()=>id})}})};
  w.backend=w.anonBackend=api;
  const el=id=>w.document.getElementById(id);
  const start = async()=>{await w.otDiscover();await el("otLoginStart").onclick();};
  return {...f,el,state,api,start};
}

test("only a configured OpenTeam provider is offered; console stays on its own passkey", async()=>{
  const {w,dom,el,state}=openTeamFixture();
  try {
    state.enabled=false; await w.otDiscover();
    assert.ok(el("otLoginOptions").classList.contains("hidden"));
    state.enabled=true; await w.otDiscover();
    assert.ok(!el("otLoginOptions").classList.contains("hidden"));
    w.sessionStorage.setItem("ks-console-entry","1"); await w.otDiscover();
    assert.ok(el("otLoginOptions").classList.contains("hidden"));
    assert.equal(el("loginBtn").disabled,false);
  } finally {dom.window.close();}
});
test("an approved link needs a member ID and a one-time code; an existing link opens the original app",async()=>{
  for (const linked of [false,true]) {
    const {w,dom,start,el,state}=openTeamFixture();
    try {
      w.sessionStorage.setItem("uh-jump","5"); state.permitted=linked;
      await start();
      if (!linked) {
        el("otLoginApproved").click();
        assert.equal(el("otLoginMemberId").required,true);
        el("otLoginCode").value="private-code";
        await el("otLoginForm").onsubmit({preventDefault(){}});
        assert.equal(state.calls.filter(c=>c[0]==="link").length,0);
        el("otLoginMemberId").value="M-sample";
        await el("otLoginForm").onsubmit({preventDefault(){}});
        assert.deepEqual(state.calls.find(c=>c[0]==="link"),["link","M-sample","private-code",""]);
        assert.equal(el("otLoginCode").value,"");
      }
      assert.equal(w.portalOpened,true);
      assert.equal(w.sessionStorage.getItem("uh-jump"),"5");
      assert.match(w.localStorage.getItem("uh-sso-token"),/^a{60}/);
      assert.doesNotMatch(JSON.stringify(w.localStorage)+JSON.stringify(w.sessionStorage),/private-code/);
    } finally {dom.window.close();}
  }
});
test("the fresh Okta proof travels in the same tab, stays separate from the normal session and preserves the selected app",async()=>{
  const before=openTeamFixture(), after=openTeamFixture("https://hub.test/?code=return-code");
  try {
    before.w.sessionStorage.setItem("uh-jump","7");await before.start();
    assert.equal(before.el("otLoginProof").querySelectorAll("[data-provider]").length,1);
    await before.w.ssoStart(2,true);
    const pending=JSON.parse(before.w.sessionStorage.getItem("uh-pkce"));
    assert.equal(new URL(before.w.assignedProvider).searchParams.get("prompt"),"login");
    assert.equal(pending.openTeam.principal,before.state.principal);
    after.w.history.replaceState(null,"","/?code=return-code&state="+pending.state);
    after.w.sessionStorage.setItem("uh-pkce",JSON.stringify(pending));
    after.w.sessionStorage.setItem("uh-jump","7");
    assert.equal(await after.w.ssoHandleRedirect(),true);
    assert.equal(after.w.localStorage.getItem("uh-sso-token"),null);
    assert.equal(after.el("otLoginMemberId").required,false);
    assert.equal(after.el("otLoginCode").value,"");
    after.el("otLoginCode").value="private-code";
    await after.el("otLoginForm").onsubmit({preventDefault(){}});
    assert.deepEqual(after.state.calls.find(c=>c[0]==="link"),["link","","private-code","temporary-company-proof"]);
    assert.deepEqual(after.state.calls.find(c=>c[0]==="logout"),["logout","temporary-company-proof"]);
    assert.equal(after.w.portalOpened,true);assert.equal(after.w.sessionStorage.getItem("uh-jump"),"7");
    assert.doesNotMatch(JSON.stringify(after.w.localStorage)+JSON.stringify(after.w.sessionStorage),/private-code|temporary-company-proof/);
  } finally { before.dom.window.close();after.dom.window.close(); }
});
test("OpenTeam refuses a changed passkey, changed directory or expired Okta round trip", async()=>{
  for (const change of ["principal","directory","expired","tab"]) {
    const {w,dom,start,state,el}=openTeamFixture();
    try {
      await start();await w.ssoStart(2,true);
      const pending=JSON.parse(w.sessionStorage.getItem("uh-pkce"));
      if(change==="principal") state.principal="different-principal";
      if(change==="directory") state.provider="different-provider";
      if(change==="expired") pending.openTeam.started=Date.now()-700000;
      if(change==="tab") w.localStorage.setItem("uh-sso-token","another-tab");
      w.sessionStorage.setItem("uh-pkce",JSON.stringify(pending));
      w.history.replaceState(null,"","/?code=return-code&state="+pending.state);
      assert.equal(await w.ssoHandleRedirect(),false);
      assert.equal(w.portalOpened,undefined);assert.equal(el("otLoginPanel").classList.contains("hidden"),true);
      assert.equal(w.localStorage.getItem("uh-sso-token"),change==="tab"?"another-tab":null);
      assert.equal(w.sessionStorage.getItem("uh-pkce"),null);
    } finally {dom.window.close();}
  }
});
test("OpenTeam renewal checks the same provider and passkey and ignores normal Hub sessions",async()=>{
  const {w,dom,start,state}=openTeamFixture();
  try {
    state.permitted=true;await start();
    const first=w.localStorage.getItem("uh-sso-token");
    const mark=JSON.parse(w.localStorage.getItem("uh-openteam-login"));mark.issued-=245000;
    w.localStorage.setItem("uh-openteam-login",JSON.stringify(mark));
    assert.equal(await w.otRenew("other-company-session"),"other-company-session");
    assert.equal(state.calls.length,1);
    state.principal="replaced";await assert.rejects(w.otRenew(first),/passkey changed/);
    state.principal=mark.principal;
    assert.notEqual(await w.otRenew(first),first);assert.equal(state.calls.length,2);
  } finally {dom.window.close();}
});
test("only an owner can configure OpenTeam, approve stable IDs or revoke a pending link",async()=>{
  const {w,dom,el,state}=openTeamFixture();
  try {
    w._role="admin";await w.refreshOpenTeamAdmin();assert.ok(el("otAdmin").classList.contains("hidden"));
    w._role="owner";await w.refreshOpenTeamAdmin();assert.equal(el("otAdminProvider").value,state.provider);
    assert.equal(el("otAdminProvider").readOnly,true);
    el("otAdminMember").value="M-sample";el("otAdminPerson").value="p_sample";
    el("otAdminApproval").dispatchEvent(new w.Event("submit",{cancelable:true}));
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(state.calls[0],["approve","M-sample","p_sample",3n]);
    assert.match(el("otAdminRows").textContent,/Awaiting member/);
    el("otAdminRows").querySelector("button").click();await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(state.calls[1],["revoke","M-sample",3n]);
    el("otAdminEnabled").checked=false;el("otAdminConfig").dispatchEvent(new w.Event("submit",{cancelable:true}));await new Promise(resolve=>setImmediate(resolve));
    assert.equal(state.calls[2][0],"config");assert.equal(state.calls[2][1][0].toText(),state.provider);assert.equal(state.calls[2][2],false);assert.equal(state.calls[2][3],3n);
  } finally {dom.window.close();}
});

test("a reload resumes the original account link without storing a code or resuming the app prematurely",async()=>{
  const first=openTeamFixture(), next=openTeamFixture();
  try {
    await first.start(); first.el("otLoginApproved").click(); first.el("otLoginCode").value="never-persist";
    const enrollment=first.w.sessionStorage.getItem("ks-ot-enrollment");
    assert.doesNotMatch(enrollment,/never-persist/);
    next.w.sessionStorage.setItem("ks-ot-enrollment",enrollment); next.w.sessionStorage.setItem("uh-jump","9");
    assert.ok(await next.w.otResumeEnrollment());
    assert.equal(next.el("otLoginPanel").classList.contains("hidden"),false);
    assert.equal(next.w.portalOpened,undefined);assert.equal(next.el("otLoginCode").value,"");
    assert.match(next.el("otLoginHelp").textContent,/unfinished/);
    next.el("otLoginCancel").click();assert.equal(next.w.sessionStorage.getItem("ks-ot-enrollment"),null);assert.equal(next.w.sessionStorage.getItem("uh-jump"),"9");
  } finally {first.dom.window.close();next.dom.window.close();}
});
test("provider verification failures leave sign-in recoverable and never offer a fresh enrollment",async()=>{
  const {w,dom,start,el,api}=openTeamFixture();
  try {
    api.signInOpenTeam=async()=>({ok:false,needsLink:false,detail:"Directory could not be verified."});
    await start();
    assert.equal(el("otLoginPanel").classList.contains("hidden"),true);assert.equal(el("loginBtn").disabled,false);
    assert.match(el("loginStatus").textContent,/Directory could not be verified/);
    assert.equal(w.sessionStorage.getItem("ks-ot-enrollment"),null);
  } finally {dom.window.close();}
});
test("owners can find and revoke records outside the initial 50 links",async()=>{
  const {w,dom,state,el}=openTeamFixture();
  try {
    state.links=Array.from({length:925},(_,i)=>({memberId:'M-'+i,pid:'p_'+i,linked:i%2===0}));
    await w.refreshOpenTeamAdmin();
    assert.equal(el("otAdminRows").querySelectorAll("tbody tr").length,50);
    el("otAdminSearch").value="p_924";el("otAdminSearch").dispatchEvent(new w.Event("input"));
    assert.equal(el("otAdminRows").querySelectorAll("tbody tr").length,1);
    el("otAdminRows").querySelector("button").click();await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(state.calls[0],["revoke","M-924",3n]);
  } finally {dom.window.close();}
});

test("a stale owner form cannot approve or revoke a matching member ID in a replacement directory",async()=>{
  for (const command of ["approve","revoke"]) {
    const {w,dom,state,el}=openTeamFixture();
    try {
      const current={memberId:"M-same-id",pid:"p_new_person",linked:false};
      state.links=[{...current,pid:"p_old_person"}];
      await w.refreshOpenTeamAdmin();
      state.provider="replacement-backend";state.revision=4n;state.links=[current];
      if (command==="approve") {
        el("otAdminMember").value=current.memberId;el("otAdminPerson").value="p_old_person";
        el("otAdminApproval").dispatchEvent(new w.Event("submit",{cancelable:true}));
      } else el("otAdminRows").querySelector("button").click();
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(state.calls[0].at(-1),3n);
      assert.deepEqual(state.links,[current]);
      assert.match(el("otAdminStatus").textContent,/reload/i);
      assert.equal(el("otAdminRetry").classList.contains("hidden"),false);
    } finally {dom.window.close();}
  }
});
