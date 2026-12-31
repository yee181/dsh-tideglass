const PREF=ID+':prefs:1', PHOTO=ID+':photo:1'
const photoPattern=/^data:image\/(webp|png);base64,[a-zA-Z0-9+/=]+$/
async function readPhoto(file) {
  if(!/^image\/(png|jpeg|webp|avif)$/.test(file.type))throw Error('请使用 JPG、PNG、WebP 或 AVIF 图片')
  if(file.size>32*1024*1024)throw Error('这张图超过 32 MB，请换一张')
  const bitmap=await createImageBitmap(file)
  try {
    const canvas=document.createElement('canvas')
    let ratio=Math.min(1,2880/Math.max(bitmap.width,bitmap.height))
    for(let i=0;i<4;i++){
      canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
      canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
      const layer=canvas.getContext('2d')
      layer.imageSmoothingQuality='high'
      layer.drawImage(bitmap,0,0,canvas.width,canvas.height)
      const str=canvas.toDataURL('image/webp',.90-i*.04)
      if(str.length<=1650000 && photoPattern.test(str))return str
      ratio*=.76
    }
    throw Error('图片无法压缩到本地存储大小，请换一张')
  } finally {bitmap.close()}
}

function material(c,mode) {
  const {base,ink,layer,side,accent}=palette(c,mode)
  const dark=mode==='dark', glass=c.material!=='plain',liquid=c.material==='liquid'
  const e=c.edge/100*(liquid?1:glass ? 0.36:0)
  const w=c.wallpaper==='photo', near='#ffffff'
  const shadow=dark?'#000919':'#193758'
  const glassOpacity=f=>glass?1-f/100:1
  const veil=glassOpacity(c.input)
  const guard=w ? 0.79:.56
  const fog=glass?'blur('+c.blur+'px) saturate(142%)':'none'
  const popup=glassOpacity(Math.min(c.popup,w?25:62))
  const vapor=glass?'blur('+Math.max(14,c.blur+6)+'px) saturate(165%)':'none'
  const depth=dark ? 0.30:.14
  const bevel='inset 0 1px 1px '+alpha(near,e*.74)+',inset 1px 0 2px '+alpha(near,e*.32)+',inset 0 -4px 6px -3px '+alpha(near,e*.64)+',inset -2px 0 6px '+alpha(accent,e*.15)+',inset 0 0 16px 1px '+alpha(near,e*(dark ? 0.16:.50))+',inset 0 -9px 11px -11px '+alpha(shadow,e*.65)
  return {
    pace:c.motion?speeds[c.speed].duration:0,
    'wall-opacity':c.wall/100, 'soften':c.soften?'blur('+c.soften+'px)':'none',
    'bleed':(-c.soften*2)+'px','position':c.posX+'% '+c.posY+'%',zoom:c.zoom/100,
    rail:alpha(side, Math.max(w ? 0.72:.18,glassOpacity(c.sidebar))),
    'rail-edge':alpha(dark?near:ink,dark ? 0.12:.105), bar:alpha(side,.65),
    chat:alpha(base,Math.max(w ? 0.82:.65,1-c.chat/100)),
    page:alpha(base,glass?(w ? 0.89:.64):1),
    shield:alpha(base,w ? 0.90:.52),'photo-veil':w?alpha(base,dark ? 0.39:.34):'transparent',
    input:alpha(layer,Math.max(w?guard:.15,veil)),button:alpha(layer,w ? 0.93:.68),
    radius:(liquid?28:glass?20:16)+'px',fog,bevel,vapor,
    float:alpha(layer,popup),sheet:alpha(layer,popup+(1-popup)*.16),
    tile:alpha(layer,glass ? 0.47:1),prism:alpha(accent,(dark ? 0.17:.10)*e),
    'float-shadow':'0 20px 46px -10px '+alpha(shadow,dark ? 0.55:.24)+',0 3px 9px '+alpha(shadow,depth*.55)+',0 0 0 1px '+alpha(ink,.095),
    width:(1+e*.65)+'px',
    edge:alpha(accent,.26+e*.43),rim:alpha(near,.15+e*.85),glint:alpha(dark?accent:near,e*.54),
    gleam:alpha(near,(dark ? 0.17:.61)*e),reflect:alpha(near,(dark ? 0.14:.59)*e),
    bottom:alpha(accent,(dark ? 0.075:.08)*e),
    shadow:'0 14px 42px -9px '+alpha(shadow,depth)+',0 2px 8px '+alpha(shadow,depth*.56)+',0 0 0 1px '+alpha(ink,.09),
    'key-shadow':'inset 0 1px 0 '+alpha(near,e*.48)+',0 3px 10px '+alpha(shadow,depth*.44)
  }
}

function apply(ctx) {
  if(typeof document==='undefined')return
  let cfg=parseConfig(null), photo='', warning='', disposed=false, removePalette, prevColors=''
  const listeners=new Set()
  let version=0, paintId=0, cachedImage=''
  const body=document.body
  const style=document.createElement('style')
  const backdrop=document.createElement('style')
  backdrop.dataset.tideglass='wall'
  style.dataset.tideglass='1'
  style.textContent=css
  const lens=mountLens()
  function read(){
    try{
      const image=localStorage.getItem(PHOTO)
      photo=image&&photoPattern.test(image)?image:''
      cfg=parseConfig(JSON.parse(localStorage.getItem(PREF)||'null'))
      if(cfg.wallpaper==='photo'&&!photo) cfg.wallpaper='auto'
    }catch(err){warning='本地设置读取失败，正在使用初始配色。';console.warn(ID,err)}
  }
  function notify(){version++;for(const fn of listeners)fn()}
  const api={
    get cfg(){return cfg}, get photo(){return photo},get warning(){return warning},
    get snapshot(){return ctx.theme.getTheme()},
    get mode(){return ctx.theme.getTheme().active.colorScheme},
    current:()=>version,listen(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
    setMode(id){ctx.theme.setTheme(id)},
    update(patch){
      cfg={...cfg,...patch}
      try{localStorage.setItem(PREF,JSON.stringify(cfg));warning=''}
      catch(err){warning='本地存储空间不足，本次修改仅在当前窗口生效。';console.warn(ID,err)}
      notify();schedule()
    },
    async upload(file){
      const image=await readPhoto(file)
      if(disposed)return
      try{localStorage.setItem(PHOTO,image)}
      catch{throw Error('本地空间不足，图片未保存。请尝试更小的图片。')}
      photo=image
      api.update({wallpaper:'photo',posX:50,posY:50,zoom:100,soften:0})
    },
    forgetPhoto(){
      try{localStorage.removeItem(PHOTO)}
      catch{warning='无法清除本地图片，请检查存储权限。';notify();return}
      photo='';api.update({wallpaper:cfg.wallpaper==='photo'?'auto':cfg.wallpaper})
    },
    wall(mode){
      const key=cfg.wallpaper
      if(key==='none')return ''
      if(key==='photo')return photo
      return art[key==='auto'?cfg.preset:Number(key)][mode]
    }
  }
  const vars=new Set()
  function setVar(k,value){
    const prop='--tg-'+k
    vars.add(prop)
    body.style.setProperty(prop,String(value))
  }
  function release(){
    lens.update({...cfg,enabled:false})
    body.removeAttribute('data-tg')
    for(const k of vars)body.style.removeProperty(k)
    vars.clear();cachedImage='';prevColors='';backdrop.textContent=''
    const old=removePalette;removePalette=null;old?.()
  }
  let prevMode=''
  function paint(){
    paintId=0
    if(disposed)return
    if(!cfg.enabled){release();return}
    const key=cfg.light.join()+cfg.dark.join()
    if(prevColors!==key){
      prevColors=key
      // Replacing the same source is atomic. Do not dispose the previous
      // layer first, which would briefly publish an unthemed snapshot.
      removePalette=ctx.theme.overrideTokens(ID,overrides(cfg))
    }
    prevMode=api.mode
    const image=api.wall(prevMode)
    if(cachedImage!==image){
      // Keep the encoded picture out of the inherited variable set.
      backdrop.textContent=image?'body[data-tg] [data-slot="root"] > div:has(> [data-shell-bottom])::after{background-image:url("'+image+'")}':''
      cachedImage=image
    }
    for(const [k,v] of Object.entries(material(cfg,prevMode)))setVar(k,v)
    body.setAttribute('data-tg',cfg.material)
    lens.update(cfg,prevMode,image)
  }
  function schedule(){
    if(!disposed&&!paintId)paintId=requestAnimationFrame(paint)
  }
  function sync(event){
    if(event.key!==null&&event.key!==PREF&&event.key!==PHOTO)return
    read();notify();schedule()
  }
  read()
  ctx.effect(()=>{
    document.head.append(style,backdrop)
    window.addEventListener('storage',sync)
    paint()
    return ()=>{
      disposed=true;cancelAnimationFrame(paintId);window.removeEventListener('storage',sync)
      release();lens.dispose();style.remove();backdrop.remove();listeners.clear()
    }
  },'汐光配色与材质')
  ctx.on('theme/change',snap=>{
    if(disposed)return
    if(snap.active.colorScheme!==prevMode&&cfg.enabled)schedule()
    notify()
  })
  const section={id:ID+'.appearance',order:48,label:()=>'汐光'}
  for(const [name,Component] of [['settings.section',makePanel(api)],['settings.section.icon',WaveIcon]])
    ctx.slots.inject(name,()=>ctx.slots.register({...section,name},Component))
}
