// Bridge to Liquid Glass. Only the selected local image is used as a texture.
// Live DSH content behind popups is handled separately by backdrop-filter.
function mountOptics(){
  let renderer, config, paletteNow, image, url, frame, lost=false
  let timing, hoverSpring, pressSpring, revision=0
  const views=new Map()
  const color=hex=>rgb(hex).map(v=>v/255)
  const invalid=(el,size)=>{
    if(el){
      const view=views.get(el)
      if(!view||size&&view.w===Math.round(size.inlineSize)&&view.h===Math.round(size.blockSize))return
      view.dirty=true
    }else{
      revision++
      for(const view of views.values())view.dirty=true
    }
    renderer?.wake()
  }
  function update(c,mode,wall){
    config=c
    timing=speeds[c.speed]
    const spring=base=>({omega:base.omega/timing.duration,zeta:base.zeta+timing.damping})
    hoverSpring=spring(optics.SPRINGS.hoverX)
    pressSpring=spring(optics.SPRINGS.press)
    paletteNow=palette(c,mode)
    if(url!==wall){
      url=wall
      image=null
      if(wall){
        const loading=new Image()
        loading.onload=()=>{if(url===wall){image=loading;invalid()}}
        loading.onerror=()=>console.warn(ID,'壁纸解码失败，玻璃暂用原生背景')
        loading.src=wall
      }
    }
    invalid()
  }
  // Reproduce CSS cover, zoom, crop and tint in local CSS pixels.
  function paint(ctx,box,origin,pad,kind){
    const c=config,p=paletteNow
    const w=origin.width+4*c.soften,h=origin.height+4*c.soften
    const px=c.posX/100,py=c.posY/100
    const factor=image?Math.max(w/image.width,h/image.height)*c.zoom/100:0
    const left=origin.left-box.left+pad-2*c.soften
    const top=origin.top-box.top+pad-2*c.soften
    ctx.save()
    ctx.fillStyle=p.base
    const opaqueFill=()=>ctx.fillRect(-w,-h,w*3,h*3)
    opaqueFill()
    if(image&&factor){
      ctx.globalAlpha=c.wall/100
      if(c.soften)ctx.filter='blur('+c.soften+'px)'
      const iw=image.width*factor,ih=image.height*factor
      ctx.drawImage(image,left+(w-iw)*px,top+(h-ih)*py,iw,ih)
      ctx.filter='none'
    }
    ctx.globalAlpha=1
    ctx.fillStyle=p.layer
    const alpha=kind==='sub'?1-subTransparency(c)/100:kind==='menu'?1-c.popup/100:1-c.input/100
    ctx.globalAlpha=c.wallpaper==='photo'?Math.max(.79,alpha):alpha*(1-.62*c.clarity/100)
    opaqueFill()
    ctx.restore()
  }
  function attach(el,fallback){
    if(lost||views.has(el)||el.getAttribute('role')==='dialog')return
    const menu=el.hasAttribute('data-menu-material')
    const preview=el.classList.contains('tg-lens-preview')
    const kind=menu?'menu':preview?'preview':'composer'
    const paintKind=menu&&el.matches(subSelector)?'sub':kind
    const root=menu?el.firstElementChild:el
    if(!root||menu&&!root.matches('[aria-hidden="true"]'))return
    if(!renderer){
      renderer=optics.getGlassEngine()
      if(!renderer){
        lost=true
        console.warn(ID,'WebGL2 不可用，正在使用 SVG 折射')
        return
      }
    }
    const canvas=document.createElement('canvas')
    canvas.className='tg-optic'
    canvas.setAttribute('aria-hidden','true')
    const ctx=canvas.getContext('2d')
    if(!ctx)return
    root.append(canvas)
    const gleam=menu?document.createElement('span'):null
    if(gleam){
      gleam.className='tg-gleam'
      root.append(gleam)
    }
    const mouse={x:0,v:0},press={x:0,v:0}
    let clientX,clientY,backdropKey=''
    const events=new AbortController()
    let over=false,held=false,focused=false,releaseAt=0
    const on=(name,fn)=>el.addEventListener(name,fn,{passive:true,signal:events.signal})
    const wake=()=>{if(config.motion)renderer.wake()}
    const release=()=>{held=false;wake()}
    function track(e){
      clientX=e.clientX
      clientY=e.clientY
    }
    on('pointerenter',e=>{track(e);over=true;wake()})
    on('pointermove',e=>{if(config.motion)track(e)})
    on('pointerleave',()=>{over=false;release()})
    on('pointerdown',e=>{
      if(e.button!==0)return
      track(e)
      held=true
      releaseAt=performance.now()+105*timing.duration
      wake()
    })
    on('pointerup',release)
    on('pointercancel',release)
    on('focusin',()=>{focused=true;wake()})
    on('focusout',e=>{if(!el.contains(e.relatedTarget)){focused=false;release()}})
    const view={
      canvas,ctx,gleam,visible:true,dirty:true,events,parts:['bend'],
      tracksCursor:()=>over&&config.motion,
      step(dt,still){
        if(still||!config.motion){
          const next=!!(mouse.x||press.x)
          mouse.x=mouse.v=press.x=press.v=0
          return next
        }
        const a=optics.stepSpring(mouse,over?1:focused? .48:0,hoverSpring,dt)
        const b=optics.stepSpring(press,held||performance.now()<releaseAt?1:0,pressSpring,dt)
        return a||b
      },
      lens(){
        if(!frame?.isConnected)frame=document.querySelector('[data-slot="root"] > div:has(> [data-shell-bottom])')
        const parent=preview?el.parentElement:frame
        if(!parent||!el.isConnected||(!image&&url))return null
        const box=el.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight
        view.w=w;view.h=h
        if(w<16||h<16||w*h>480000){el.removeAttribute('data-tg-optic');return null}
        const origin=parent.getBoundingClientRect()
        const pad=menu?0:7
        const r=parseFloat(getComputedStyle(el).borderTopLeftRadius)||22
        const e=config.edge/100,t=press.x,m=mouse.x
        const swell=menu?0:m*1.2+t*1.7
        const clear=config.clarity/100
        const unit=Math.min(h/120,.86),depth=Math.min(h*.335,menu?18:32-clear*16)
        const tint=paletteNow
        const pointerX=clientX===undefined?0:clientX-box.left-w/2
        const pointerY=clientY===undefined?0:clientY-box.top-h/2
        if(gleam){
          const x=over&&config.motion?pointerX+w/2:w*.10
          const y=over&&config.motion?pointerY+h/2:-h*.02
          gleam.style.translate=Math.round(x)+'px '+Math.round(y)+'px'
        }
        // Spring motion changes shader uniforms, not the underlying wallpaper.
        // A displaced, resized or recoloured surface must sample its new crop.
        const back=(layer,_front,kept)=>{
          const key=[revision,origin.width,origin.height,origin.left-box.left,origin.top-box.top,w,h].join('|')
          if(kept&&backdropKey===key)return 'same'
          paint(layer,box,origin,pad,paintKind)
          backdropKey=key
        }
        const draw=(layer)=>paint(layer,box,origin,pad,paintKind)
        return {
          left:-pad-el.clientLeft,top:-pad-el.clientTop,width:w+2*pad,height:h+2*pad,
          cx:w/2+pad,cy:h/2+pad,hx:w/2+swell,hy:h/2+swell,bodyX:0,
          radius:r+swell,unit,bevel:Math.min(48,r/unit*1.15),band:depth/unit,
          shadow:0,shadowSoftness:16,shadowOffset:8,
          strength:e*(1.42+.22*m+.22*t),edgeClear:.4,color:color(tint.layer),surface:color(tint.base),
          borderAlpha:0,borderWidth:0,
          tune:{rim:1.24+.28*clear,rimWidth:1.34-.49*clear,fresnel:1.55,inner:1.20-.52*clear,caustic:1.5,reflection:.9,
            mirror:1.12,bendCurve:1.27,saturation:1.18},
          refraction:{
            front:false,paint:back,refract:54*e*(1+.25*t),magnify:.035+.025*m+.055*t,
            dispersion:.2,blurCenter:.25,blurEdge:1,frost:0,
            blur:config.blur*.39*(1-.87*clear),blurMix:.48-.25*clear,
            bezel:{depth,bend:depth*(1.68+.83*clear+.2*m+.48*t)*e,zoom:1+(.045-.032*clear)*e+.024*m+.048*t,
              split:.136-.072*clear,shine:.74+.19*clear}
          },
          reflection:{height:h,paint:draw},
          glow:{x:pointerX,y:pointerY,r:122*(1+t*.65),amount:Math.max(0,.105*m+.21*t)},
          cursorLight:config.motion,cursorMix:Math.min(1,Math.max(0,m)),pointerLight:config.motion,
          screenX:box.left+w/2,screenY:box.top+h/2
        }
      },
      drawn(){if(el.dataset.tgOptic!==kind)el.dataset.tgOptic=kind},
      lost(){lost=true;el.removeAttribute('data-tg-optic');canvas.hidden=true;gleam?.remove();fallback()}
    }
    views.set(el,view)
    renderer.add(view)
    return true
  }
  function detach(el){
    const view=views.get(el)
    if(!view)return
    view.events.abort()
    renderer.remove(view)
    view.canvas.remove()
    view.gleam?.remove()
    el.removeAttribute('data-tg-optic')
    views.delete(el)
    return view.canvas
  }
  function dispose(){
    for(const el of views.keys())detach(el)
    renderer?.dispose()
    url=image=frame=renderer=null
    lost=false
  }
  return {attach,detach,dispose,update,invalid}
}
