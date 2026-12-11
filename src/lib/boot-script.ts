export const INTRO_KEY = "intellate:intro-seen";

export type BootState = {
  scene: "live" | "static";
  /** play → the launch film covers the page; reveal → hero staggers in; done. */
  intro: "play" | "reveal" | "done";
  reducedMotion: boolean;
  staticReason: "" | "reduced-motion" | "no-webgl" | "forced";
};

declare global {
  interface Window {
    __intellateBoot?: BootState;
  }
}

/**
 * Runs synchronously in <head> before first paint. Decides whether the live
 * scene runs; without JavaScript none of these attributes exist and the page
 * renders its static, fully readable layout.
 *
 * The launch film plays once per visit (browser session), only on the home page (the only page
 * that has it: anywhere else, "play" would hide the page with nothing to reveal it, e.g. a card
 * opened from a QR code), only with the live scene, never with reduced motion or Save-Data.
 *
 * Test overrides: ?intro=play|skip, ?motion=reduce, ?webgl=off, ?scene=static.
 */
export const THEME_KEY = "intellate-theme";
export type Theme = "light" | "dark";

export const bootScript = `(function(){
var d=document.documentElement,q=new URLSearchParams(location.search);
var t=null;try{t=localStorage.getItem('${THEME_KEY}');}catch(e){}
if(q.get('theme')==='light'||q.get('theme')==='dark')t=q.get('theme');
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
d.setAttribute('data-theme',t);
var rm=matchMedia('(prefers-reduced-motion: reduce)').matches||q.get('motion')==='reduce';
var gl=false;
if(q.get('webgl')!=='off'){try{var c=document.createElement('canvas');var x=c.getContext('webgl2')||c.getContext('webgl');gl=!!x;if(x){var ri=x.getExtension('WEBGL_debug_renderer_info');var rn=ri?String(x.getParameter(ri.UNMASKED_RENDERER_WEBGL)):'';if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(rn))gl=false;}var l=x&&x.getExtension('WEBGL_lose_context');if(l)l.loseContext();}catch(e){}}
var forced=q.get('scene')==='static';
var live=gl&&!rm&&!forced;
var seen=false;try{seen=sessionStorage.getItem('${INTRO_KEY}')==='1';}catch(e){}
var cn=navigator.connection;var slow=!!(cn&&(cn.saveData||/2g/.test(cn.effectiveType||'')));
var iq=q.get('intro');
var home=location.pathname==='/';
var play=live&&home&&(iq==='play'||(iq!=='skip'&&!seen&&!slow));
var s={scene:live?'live':'static',intro:play?'play':'done',reducedMotion:rm,staticReason:live?'':rm?'reduced-motion':forced?'forced':'no-webgl'};
window.__intellateBoot=s;
d.setAttribute('data-js','');d.setAttribute('data-scene',s.scene);d.setAttribute('data-intro',s.intro);
if(rm)d.setAttribute('data-motion','reduce');
var cvOff=function(){d.setAttribute('data-cv','off');};
if(location.hash)cvOff();
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href*="#"]');if(a)cvOff();},true);
window.addEventListener('hashchange',cvOff);
})();`;

export function applyBootAttributes(s: BootState) {
  const d = document.documentElement;
  d.setAttribute("data-js", "");
  d.setAttribute("data-scene", s.scene);
  d.setAttribute("data-intro", s.intro);
  if (s.reducedMotion) d.setAttribute("data-motion", "reduce");
}

/** Single writer for document-level mode attributes, so dev remounts can re-apply them. */
export function updateBoot(patch: Partial<BootState>) {
  const current = window.__intellateBoot;
  if (!current) return;
  const next = { ...current, ...patch };
  window.__intellateBoot = next;
  applyBootAttributes(next);
}
