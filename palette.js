const ID='dsh-tideglass'
const presets = [
  {name:'潮汐', light:['#eff7ff','#006586'], dark:['#0b192c','#6ee4ed']},
  {name:'晚霞', light:['#fff5f1','#a1344e'], dark:['#25172a','#ffaf9e']},
  {name:'竹露', light:['#f0faf4','#04664e'], dark:['#0c211d','#83e9ba']},
  {name:'月白', light:['#f7f8fa','#4d539e'], dark:['#181a23','#c1c8ff']}
]
// Scale decorative time only. The host owns actions, focus and dismissal.
const speeds={
  elegant:{label:'优雅',duration:1.8,damping:.25},
  balanced:{label:'均衡',duration:1.35,damping:.13},
  fast:{label:'快速',duration:1,damping:0}
}
const defaults = {
  preset:0, enabled:true, material:'liquid', wallpaper:'auto',paused:false,sceneFps:24,
  light:[...presets[0].light], dark:[...presets[0].dark],
  sidebar:42, input:66, clarity:65, popup:46, chat:18, blur:9, edge:78,
  subStyle:'auto',newStyle:'auto',sendStyle:'auto',subOpacity:46,newOpacity:32,sendOpacity:32,
  shade:true,shadePower:50,shadeSize:42,shadeY:14,
  wall:94, soften:0, posX:50, posY:50, zoom:100, motion:true, speed:'elegant'
}
const fields={
  sceneFps:[15,30],clarity:[0,100],
  subOpacity:[0,75],newOpacity:[0,90],sendOpacity:[0,80],shadePower:[0,100],shadeSize:[0,80],shadeY:[-20,40],
  preset:[0,presets.length-1],sidebar:[0,80],input:[0,85],popup:[0,62],chat:[0,35],
  blur:[0,40],edge:[0,100],wall:[0,100],soften:[0,40],posX:[0,100],posY:[0,100],zoom:[100,220]
}
const HEX=/^#[0-9a-f]{6}$/i
function parseConfig(raw) {
  const c={...defaults}
  for(const [k,[min,max]] of Object.entries(fields)) {
    if(Number.isInteger(raw?.[k])) c[k]=Math.max(min,Math.min(max,raw[k]))
  }
  for(const k of ['enabled','motion','shade','paused']) if(typeof raw?.[k]==='boolean') c[k]=raw[k]
  for(const k of ['subStyle','newStyle','sendStyle'])if(['auto','plain','frost','liquid'].includes(raw?.[k]))c[k]=raw[k]
  if(typeof raw?.speed==='string'&&Object.hasOwn(speeds,raw.speed)) c.speed=raw.speed
  if(['liquid','frost','plain'].includes(raw?.material)) c.material=raw.material
  if(['auto','photo','live','none','0','1','2','3'].includes(raw?.wallpaper)) c.wallpaper=raw.wallpaper
  for(const mode of ['light','dark']) {
    const a=raw?.[mode]
    if(Array.isArray(a)&&a.length===2&&a.every(x=>typeof x==='string'&&HEX.test(x))) c[mode]=a
  }
  return c
}
const resolveStyle=(cfg,key)=>cfg[key]==='auto'?cfg.material:cfg[key]
const subTransparency=c=>Math.min(c.subStyle==='auto'?c.popup:c.subOpacity,isLocal(c.wallpaper)?25:75)
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
function mix(a,b,t) {
  const v=rgb(b)
  return '#'+rgb(a).map((x,i)=>Math.round(x+(v[i]-x)*t).toString(16).padStart(2,'0')).join('')
}
const alpha=(hex,f)=>'rgba('+rgb(hex).join(',')+','+f+')'
function lum(hex) {
  const a=rgb(hex).map(v=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4)
  return a[0]*.2126+a[1]*.7152+a[2]*.0722
}
function contrast(a,b) {
  const x=lum(a)+.05,y=lum(b)+.05
  return Math.max(x,y)/Math.min(x,y)
}
// Keep the hue the user asked for. Only shift lightness if the host's
// foreground would become illegible on the surface or button.
function legible(color,bg,toward,min) {
  if(contrast(color,bg)>=min) return color
  let lo=0,hi=1
  for(let n=0;n<10;n++){
    const m=(lo+hi)/2
    if(contrast(mix(color,toward,m),bg)>=min)hi=m
    else lo=m
  }
  return mix(color,toward,hi)
}
function palette(cfg,mode) {
  const dark=mode==='dark', paper=dark?'#03080f':'#ffffff', ink=dark?'#f5faff':'#0d1524'
  const [seed,highlight]=cfg[mode]
  const base=legible(seed,ink,paper,13)
  const accent=legible(highlight,base,ink,5.7)
  const white='#ffffff'
  const primary=legible(highlight,white,'#000000',4.6)
  const layer=mix(base,dark?ink:white,dark ? 0.055:.66)
  const side=mix(base,accent,dark ? 0.04:.055)
  const soft=mix(layer,accent,dark ? 0.16:.105)
  const secondary=legible(mix(ink,base,.18),layer,ink,6)
  const muted=legible(mix(ink,base,.29),layer,ink,5)
  const border=alpha(ink,dark ? 0.16:.14)
  const wash=(f)=>alpha(accent,f)
  const tokens={
    'bg-base':base, 'bg-layer-1':layer, 'bg-layer-2':mix(layer,ink,.024),
    'bg-layer-3':mix(layer,ink,.047),'bg-module-platform':mix(base,ink,.04),
    'bg-overlay':mix(layer,ink,.052),'bg-multi-select':soft,
    'appearance-selected-fill':soft,'appearance-selected-border':accent,
    'label-primary':ink,'label-primary-bluish':ink,'label-secondary':secondary,
    'label-tertiary':muted,'label-caption':muted,'label-primary-dimmed':secondary,
    'brand-primary':ink,'brand-text':ink,'brand-primary-new-colorprimary-new-color':accent,
    'button-info-fill':primary,'button-info-hover':mix(primary,'#000000',.13),
    'button-elevated-fill':mix(layer,ink,.055),'button-floating-fill':layer,
    'button-floating-hover':soft,'button-ghost-active-fill':soft,
    'button-ghost-active-hover':mix(soft,accent,.04),'button-ghost-active-border':border,
    'link':accent,'state-business-primary':accent,'state-business-tertiary':soft,
    'border-l1':alpha(ink,.065),'border-l2':border,'border-l3':alpha(ink,.2),
    'border-l4':alpha(ink,.27),'border-selected':wash(.6),
    'card-fill':mix(layer,ink,.025),'card-fill-hover':soft,
    'interactive-bg-hover':wash(.095),'interactive-bg-hover-accent':wash(.13),
    'interactive-bg-active':wash(.155),'interactive-bg-hover-solid':soft,
    'markdown-code-block':mix(base,paper,dark ? 0.34:.1),
    'markdown-code-block-banner':mix(base,ink,.072),'markdown-inline-code':mix(base,ink,.089),
    'menu-group-header-fill':layer,'menu-icon':secondary
  }
  const specific={'sidebar-fill':side,'sidebar-nav-item-active':wash(.17),
    'sidebar-nav-item-active-accent':soft,'input-major':layer,'menu':layer,
    'bubble':soft,'bubble-highlight':mix(soft,accent,.12),'selector':soft,'tip':layer}
  return {base,ink,side,layer,soft,accent,secondary,muted,primary,border,tokens,specific}
}
function overrides(c) {
  const light=palette(c,'light'),dark=palette(c,'dark'), out={}
  for(const key of ['tokens','specific']) {
    const prefix=key==='tokens'?'--dsw-alias-':'--dsw-specific-'
    for(const name in light[key]) out[prefix+name]={light:light[key][name],dark:dark[key][name]}
  }
  for(const name of ['base','ink','side','layer','accent','muted','soft','secondary','primary','border'])
    out['--tg-'+name]={light:light[name], dark:dark[name]}
  return out
}

const isLocal=wall=>wall==='photo'||wall==='live'
