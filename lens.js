// Sample just the backdrop. Curved edges bend the background toward the
// optical centre. The middle of the glass and all UI hit areas stay still.
function lensMap(width,height,radius) {
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1216/width,520/height)
  const w=canvas.width=Math.max(1,Math.round(width*scale))
  const h=canvas.height=Math.max(1,Math.round(height*scale))
  const ctx=canvas.getContext('2d')
  const buf=ctx.createImageData(w,h)
  const r=Math.min(w/2,h/2,radius*scale), band=Math.min(21*scale,r)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4, u=x+.5-w/2, v=y+.5-h/2
    const dx=Math.max(0,Math.abs(u)-w/2+r),dy=Math.max(0,Math.abs(v)-h/2+r)
    const length=Math.sqrt(dx*dx+dy*dy), depth=(r-length)/band
    const n=(length>0&&depth>=0&&depth<1)
      ? (Math.sin(Math.PI*Math.sqrt(depth))*(1-depth)-.28*Math.exp(-30*depth))/length : 0
    buf.data[i]=128-Math.sign(u)*dx*n*157
    buf.data[i+1]=128-Math.sign(v)*dy*n*157
    // Blue is independent of the displacement channels. It masks a thinner,
    // clearer optical edge into the diffused centre without blurring text.
    buf.data[i+2]=depth>=0&&depth<.8 ? 202*(1-depth/.8)**1.45 : 0
    buf.data[i+3]=255
  }
  ctx.putImageData(buf,0,0)
  return canvas.toDataURL()
}

const subSelector='[data-submenu-layout],[data-menu-material][class*="_submenu"]'
const newSelector='[data-slot="sidebar"] button[class*="_newSession"]'
const lensSelector=[newSelector,
  '[data-conversation-variant="main"] [data-composer-card]', '.tg-lens-preview',
  '[data-menu-material="translucent"]','[role="dialog"][data-shortcut-modal="settings"]',
  '[role="presentation"] > [role="dialog"][aria-modal="true"][class*="_dialog"]'
].join(',')
function mountLens(){
  const gpu=mountOptics(), motion=mountMotion()
  const ns='http://www.w3.org/2000/svg'
  function node(parent,name,attrs) {
    const el=document.createElementNS(ns,name)
    for(const k in attrs)el.setAttribute(k,attrs[k])
    parent.append(el)
    return el
  }
  const svg=node(document.body,'svg',{width:0,height:0,'aria-hidden':'true'})
  svg.style.cssText='position:absolute;pointer-events:none;overflow:hidden'
  const defs=node(svg,'defs',{}), surfaces=new Map(), maps=new Map()
  // Refract the live control track, never a screenshot of its surroundings.
  const thumb=node(defs,'filter',{id:'tg-thumb-lens',x:0,y:0,width:30,height:22,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'})
  node(thumb,'feImage',{href:lensMap(30,22,11),width:30,height:22,preserveAspectRatio:'none',result:'map'})
  const thumbBend=node(thumb,'feDisplacementMap',{in:'SourceGraphic',in2:'map',xChannelSelector:'R',yChannelSelector:'G',scale:10})
  const send=node(defs,'filter',{id:'tg-send-lens',x:0,y:0,width:32,height:32,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'})
  node(send,'feImage',{href:lensMap(32,32,16),width:32,height:32,preserveAspectRatio:'none',result:'map'})
  const sendBend=node(send,'feDisplacementMap',{in:'SourceGraphic',in2:'map',xChannelSelector:'R',yChannelSelector:'G',scale:10})
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const opaque=matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)')
  let serial=0,active=false,cfg,currentMode,wall
  function strength(s){
    const intensity=cfg.edge/100
    s.bend.setAttribute('scale',String(Math.min(s.radius*2.5,56)*intensity))
    if(s.frost){
      const blur=s.menu?Math.max(14,cfg.blur+6):cfg.blur
      s.frost.setAttribute('stdDeviation',String(blur))
      s.mask.setAttribute('values','0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 '+intensity+' 0 0')
    }
  }
  function draw(s){
    const w=s.el.offsetWidth,h=s.el.offsetHeight
    if(w<40||h<24)return
    const r=parseFloat(getComputedStyle(s.el).borderTopLeftRadius)||18
    if(s.w===w&&s.h===h&&s.radius===r)return
    s.w=w;s.h=h;s.radius=r
    // Chromium resolves a percentage-sized feImage in a zero-sized SVG to
    // an empty field. Match both filter regions in CSS pixels instead.
    for(const el of [s.filter,s.map]){
      el.setAttribute('width',w)
      el.setAttribute('height',h)
    }
    const key=w+'x'+h+':'+r
    let map=maps.get(key)
    if(!map){
      map=lensMap(w,h,r)
      if(maps.size>=8)maps.delete(maps.keys().next().value)
      maps.set(key,map)
    }
    s.map.setAttribute('href',map)
    strength(s)
    const finish=s.frost?'saturate('+(s.menu?'158':'145')+'%)':'var(--tg-vapor)'
    s.el.style.setProperty('--tg-bend',finish+' url("#'+s.filter.id+'")')
  }
  const resize=new ResizeObserver(entries=>{
    for(const {target,borderBoxSize} of entries){
      const s=surfaces.get(target)
      if(!s)continue
      if(!s.filter){gpu.invalid(target,borderBoxSize?.[0]);continue}
      clearTimeout(s.timer)
      if(!s.w)draw(s)
      else if(s.w!==target.offsetWidth||s.h!==target.offsetHeight)s.timer=setTimeout(()=>draw(s),90)
    }
  })
  function move(e){
    if(!cfg.motion||reduced.matches||e.pointerType==='touch')return
    const s=surfaces.get(e.currentTarget)
    if(!s||s.el!==e.target.closest(lensSelector))return
    s.x=e.clientX;s.y=e.clientY
    if(!s.raf)s.raf=requestAnimationFrame(()=>{
      s.raf=0
      const b=s.el.getBoundingClientRect()
      s.el.style.setProperty('--tg-x',Math.round(s.x-b.left)+'px')
      s.el.style.setProperty('--tg-y',Math.round(s.y-b.top)+'px')
    })
  }
  function reset(s){
    cancelAnimationFrame(s.raf);s.raf=0
    s.el.style.removeProperty('--tg-x')
    s.el.style.removeProperty('--tg-y')
  }
  function leave(e){reset(surfaces.get(e.currentTarget))}
  function fallback(s){
    const {el}=s
    if(s.filter||!surfaces.has(el)||!el.isConnected)return
    const filter=node(defs,'filter',{id:'tg-lens-'+(++serial),x:0,y:0,filterUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'})
    const map=node(filter,'feImage',{result:'rim',x:0,y:0,preserveAspectRatio:'none'})
    const bend=node(filter,'feDisplacementMap',{in:'SourceGraphic',in2:'rim',xChannelSelector:'R',yChannelSelector:'G',result:'bent'})
    Object.assign(s,{filter,map,bend})
    // Large modal pages contain long, scrollable trees. Keep their light
    // stationary and track the pointer only on the small floating controls.
    if(el.getAttribute('role')!=='dialog'){
      // One map, two paths. Keep the refracted image sharp at the rim and
      // blur the interior. Modal panels use a single pass to cap GPU work.
      s.frost=node(filter,'feGaussianBlur',{in:'SourceGraphic',edgeMode:'duplicate',result:'frosted'})
      s.mask=node(filter,'feColorMatrix',{in:'rim',type:'matrix',result:'clear'})
      node(filter,'feComposite',{in:'bent',in2:'clear',operator:'in',result:'lip'})
      node(filter,'feComposite',{in:'lip',in2:'frosted',operator:'over'})
      el.addEventListener('pointermove',move,{passive:true})
      el.addEventListener('pointerleave',leave)
    }
    resize.observe(el)
  }
  function attach(el,initial=false){
    if(surfaces.has(el)||!el.isConnected||el.closest(".tg-exit"))return
    const s={el,menu:el.hasAttribute('data-menu-material')}
    surfaces.set(el,s)
    motion.attach(el,initial===true)
    const style=el.matches(subSelector)?resolveStyle(cfg,'subStyle'):el.matches(newSelector)?resolveStyle(cfg,'newStyle'):cfg.material
    if(style!=='liquid'||!cfg.edge)return
    if(el.matches(newSelector)){fallback(s);return}
    // WebGL already bends the edge. Use one native blur for the live centre
    // and reserve the SVG displacement texture for the fallback path.
    if(cfg.wallpaper!=='live'&&gpu.attach(el,()=>{resize.unobserve(el);fallback(s)}))resize.observe(el)
    else fallback(s)
  }
  function detach(s){
    const {el}=s
    motion.detach(el,gpu.detach(el))
    clearTimeout(s.timer);reset(s)
    resize.unobserve(el)
    el.removeEventListener('pointermove',move)
    el.removeEventListener('pointerleave',leave)
    el.style.removeProperty('--tg-bend')
    s.filter?.remove()
    surfaces.delete(el)
  }
  // Submenus are independent body portals. Only inspect added subtrees, never
  // rescan the full transcript as tokens arrive. All surfaces share observers.
  const watch=new MutationObserver(records=>{
    for(const rec of records)for(const el of rec.addedNodes){
      if(!(el instanceof HTMLElement)||!el.isConnected)continue
      if(el.matches(lensSelector))attach(el)
      if(el.childElementCount)el.querySelectorAll(lensSelector).forEach(attach)
    }
    for(const s of surfaces.values())if(!s.el.isConnected)detach(s)
  })
  function update(next,mode=currentMode,image=wall){
    const changed=cfg&&((next.wallpaper==='live')!==(cfg.wallpaper==='live')||next.material!==cfg.material||next.subStyle!==cfg.subStyle||next.newStyle!==cfg.newStyle||!!next.edge!==!!cfg.edge)
    cfg=next
    if(cfg.enabled)for(const bend of [thumbBend,sendBend])bend.setAttribute("scale",String(cfg.edge*.14))
    currentMode=mode;wall=image
    const on=cfg.enabled&&!opaque.matches&&[cfg.material,cfg.subStyle,cfg.newStyle].includes('liquid')
    if(on)gpu.update(reduced.matches?{...cfg,motion:false}:cfg,mode,image)
    motion.update(cfg.enabled&&cfg.material==='liquid'&&cfg.motion&&!reduced.matches&&!opaque.matches,cfg.speed)
    if(active&&on&&changed){
      for(const s of surfaces.values())detach(s)
      document.querySelectorAll(lensSelector).forEach(el=>attach(el,true))
    }
    if(on!==active){
      active=on
      if(on){
        document.querySelectorAll(lensSelector).forEach(el=>attach(el,true))
        watch.observe(document.body,{childList:true,subtree:true})
      }else{
        watch.disconnect()
        for(const s of surfaces.values())detach(s)
        // Keep one compiled program while changing materials. Views and
        // textures are released above, the renderer is retired on unload.
        maps.clear()
        if(!cfg.enabled)gpu.dispose()
      }
    }
    for(const s of surfaces.values()){
      if(s.radius)strength(s)
      if(!cfg.motion||reduced.matches)reset(s)
    }
  }
  const refresh=()=>update(cfg)
  for(const query of [reduced,opaque])query.addEventListener('change',refresh)
  return {
    update,
    dispose(){
      for(const query of [reduced,opaque])query.removeEventListener('change',refresh)
      update({enabled:false})
      gpu.dispose();motion.dispose()
      svg.remove()
    }
  }
}
