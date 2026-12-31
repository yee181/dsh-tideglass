// DSH retains focus and hit testing. Only an inert visual layer can outlive a portal.
function mountMotion(){
  const active=new Set()
  const exits=new Map()
  const bounds=new ResizeObserver(entries=>{
    for(const {target} of entries){
      const s=menus.get(target)
      if(s&&enabled&&target.isConnected)s.box=target.getBoundingClientRect()
    }
  })
  function clearExit(key){
    const exit=exits.get(key)
    if(!exit)return
    exits.delete(key)
    exit.animation.cancel()
    exit.layer.remove()
    exit.shade?.remove()
  }
  function close(el,s,rim){
    const b=s.box
    if(!enabled||!b?.width||!b.height||el.isConnected||document.hidden||el.dataset.menuPhase==='replace')return
    if([...menus.values()].some(other=>other!==s&&other.key===s.key&&other.root.isConnected))return
    clearExit(s.key)
    const layer=document.createElement('div')
    layer.className='tg-exit'
    layer.inert=true
    layer.setAttribute('aria-hidden','true')
    const menu=s.menu
    const origin=s.origin||'50% 50%'
    Object.assign(layer.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px',transformOrigin:origin,borderRadius:s.radius})
    const glass=document.createElement('div')
    glass.className='tg-exit-glass'
    layer.dataset.kind=s.key
    layer.append(glass)
    // Keep the last rendered rim without another GPU pass.
    if(rim&&!rim.hidden)glass.append(rim)
    const gleam=document.createElement('div')
    gleam.className='tg-exit-light'
    gleam.style.transformOrigin=origin
    glass.append(gleam)
    // Only the theme's own colour and range controls may be copied.
    const unsafe='textarea,iframe,video,audio,img,object,embed,script,style,[contenteditable],input:not(.tg-panel :is([type=color],[type=text],[type=range],[type=file][hidden]))'
    let copy
    const offsets=[]
    if(!el.querySelector(unsafe)&&el.getElementsByTagName('*').length<420){
      copy=el.cloneNode(true)
      copy.classList.add('tg-exit-content')
      for(const attr of ['data-menu-material','data-shortcut-modal','data-tg-optic','data-menu-phase','aria-modal','aria-hidden'])copy.removeAttribute(attr)
      copy.style.removeProperty('--dsh-menu-anchor')
      if(s.scroll){
        const from=el.querySelectorAll('*'),to=copy.querySelectorAll('*')
        for(const [node,y] of s.scroll){
          const twin=to[Array.prototype.indexOf.call(from,node)]
          if(twin)offsets.push([twin,y])
        }
      }
      copy.querySelectorAll('canvas,.tg-gleam,.tg-optic,input[type=file]').forEach(n=>n.remove())
      copy.querySelectorAll('[data-tg-nav]').forEach(n=>n.removeAttribute('data-tg-nav'))
      for(const node of [copy,...copy.querySelectorAll('[id],[role],[autofocus],[name],[form]')]){
        for(const key of ['id','role','autofocus','name','form'])node.removeAttribute(key)
      }
      layer.append(copy)
    }
    const duration=Math.round((menu?155:183)*timing.duration)
    const options={duration,fill:'forwards'}
    let shade
    if(!menu&&el.dataset.shortcutModal==='settings'){
      shade=document.createElement('div')
      shade.className='tg-exit-shade'
      shade.setAttribute('aria-hidden','true')
      document.body.append(shade)
      shade.animate([{opacity:1},{opacity:0}],{...options,easing:'ease-out'})
    }
    document.body.append(layer)
    for(const [node,y] of offsets)node.scrollTop=y
    // The return vector belongs to the trigger. Row geometry is transient.
    const end=menu?s.returnPose||'scale(.96)':'translateY(7px) scale(.976)'
    const frames=[{opacity:1,transform:'none'},{opacity:0,transform:end}]
    const ease={...options,easing:'cubic-bezier(.32,.04,.36,1)'}
    if(copy)copy.animate(frames,ease)
    const animation=glass.animate(frames,ease)
    gleam.animate([{opacity:0},{opacity:.38,offset:.42},{opacity:0}],options)
    exits.set(s.key,{layer,animation,shade})
    animation.onfinish=()=>{if(exits.get(s.key)?.layer===layer)clearExit(s.key)}
  }
  let enabled=false, anchor=null, timing
  function mark(e){
    anchor=e.pointerType==='touch'?null:{x:e.clientX,y:e.clientY,time:performance.now()}
  }
  function animate(el,frames,ms,easing){
    const a=el.animate(frames,{duration:ms*timing.duration,easing})
    active.add(a)
    a.oncancel=a.onfinish=()=>active.delete(a)
  }
  function open(el,s){
    if(!enabled||!el.isConnected)return
    s.box=el.getBoundingClientRect()
    s.radius=getComputedStyle(el).borderTopLeftRadius
    if(!s.menu){
      // Modal panes are fixed-position ancestors. Move only their own light.
      if(el.getAttribute('role')==='dialog'){
        animate(el,[{opacity:.32},{opacity:1}],180,'ease-out')
      }
      return
    }
    const b=s.box
    if(!b.width||!b.height)return
    const point=anchor&&performance.now()-anchor.time<850?anchor:null
    const sub=el.hasAttribute('data-submenu-layout')
    if(sub&&s.key!=='sub'){s.key='sub';clearExit(s.key)}
    const cx=b.x+b.width*.5,cy=b.y+b.height*.5
    const parent=sub&&[...menus.values()].find(m=>m.key==='menu')?.box
    const side=el.dataset.anchorSide
    const dx=point?(point.x-cx)/b.width:0
    const dy=point?(point.y-cy)/b.height:0
    const horizontal=sub||side==='left'||side==='right'||(!side&&Math.abs(dx)>Math.abs(dy))
    const direction=sub?(parent&&parent.left>b.left?1:-1):
      side==='top'||side==='left'?1:side==='bottom'||side==='right'?-1:Math.sign(horizontal?dx:dy)||-1
    const clamp=v=>Math.max(.08,Math.min(.92,v+.5))
    const origin=(clamp(horizontal?direction:dx)*100)+'% '+(clamp(horizontal?dy:direction)*100)+'%'
    const travel=direction*(sub?4:5)
    const move=horizontal?'translateX('+travel+'px)':'translateY('+travel+'px)'
    s.origin=origin
    s.returnPose=move+' scale(.948)'
    animate(s.root,[
      {transformOrigin:origin,transform:move+' scale(.944)',opacity:.12},
      {transformOrigin:origin,transform:'none',opacity:1}
    ],211,'cubic-bezier(.19,.76,.24,1)')
    for(const node of el.children)if(node!==s.root&&node.getAttribute('aria-hidden')!=='true'){
      animate(node,[{opacity:.12},{opacity:1}],165,'cubic-bezier(.19,.72,.25,1)')
    }
  }
  function hide(s){
    if(s.last){
      s.root.removeAttribute('data-tg-hover')
      s.root.removeAttribute('data-tg-sweep')
      s.last=null
    }
  }
  function hover(e){
    if(!enabled||!(e.target instanceof Element))return
    const row=e.target.closest('[role="menuitem"],[role="menuitemradio"],[role="menuitemcheckbox"],[role="option"]')
    const host=e.currentTarget
    const s=menus.get(host)
    if(!s||row===s.last)return
    if(!row||row.matches(':disabled,[aria-disabled="true"],[class*="_danger"]'))return hide(s)
    const r=row.getBoundingClientRect(),b=host.getBoundingClientRect()
    s.box=b
    if(!r.height||r.height>125||r.top<b.top-1||r.bottom>b.bottom+1)return hide(s)
    const x=r.left-b.left,y=r.top-b.top
    // A slow start on every crossed row can leave the highlight a row or
    // more behind. Shorten only the tracking phase of a continuous sweep.
    const now=performance.now()
    s.root.toggleAttribute('data-tg-sweep',!!s.last&&now-s.changed<255*timing.duration)
    s.changed=now
    const css=s.root.style
    if(s.rowX!==x)css.setProperty('--tg-row-x',x+'px')
    if(s.rowY!==y)css.setProperty('--tg-row-y',y+'px')
    if(s.w!==r.width)css.setProperty('--tg-row-w',r.width+'px')
    if(s.h!==r.height)css.setProperty('--tg-row-h',r.height+'px')
    s.rowX=x;s.rowY=y;s.w=r.width;s.h=r.height
    if(!s.last)s.root.setAttribute('data-tg-hover','')
    s.last=row
  }
  const menus=new Map()
  function navLens(el,s){
    const nav=el.querySelector('nav [class$="_navList"]')
    if(!nav)return
    function move(){
      const current=nav.querySelector('button[aria-current="true"]')
      nav.toggleAttribute('data-tg-nav',!!current)
      if(!current)return
      nav.style.setProperty('--tg-tab-top',current.offsetTop+'px')
      nav.style.setProperty('--tg-tab-left',current.offsetLeft+'px')
      nav.style.setProperty('--tg-tab-height',current.offsetHeight+'px')
      nav.style.setProperty('--tg-tab-width',current.offsetWidth+'px')
    }
    const change=new MutationObserver(move),size=new ResizeObserver(move)
    change.observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-current']})
    size.observe(nav)
    move()
    s.endNav=()=>{
      change.disconnect();size.disconnect()
      nav.removeAttribute('data-tg-nav')
      for(const k of ['top','left','height','width'])nav.style.removeProperty('--tg-tab-'+k)
    }
  }
  function attach(el,initial){
    if(!el.hasAttribute('data-menu-material')&&el.getAttribute('role')!=='dialog')return
    const s={menu:el.hasAttribute('data-menu-material'),root:el.firstElementChild}
    if(!s.root)return
    s.key=s.menu?(el.matches('[data-submenu-layout],[class*="_submenu"]')?'sub':'menu'):'dialog'
    clearExit(s.key)
    if(s.key==='menu')clearExit('sub')
    menus.set(el,s)
    bounds.observe(el)
    if(el.dataset.shortcutModal==='settings')navLens(el,s)
    if(!initial)s.raf=requestAnimationFrame(()=>open(el,s))
    else s.radius=getComputedStyle(el).borderTopLeftRadius
    s.track=event=>{
      const node=event.target
      if(node===el||!el.contains(node))return
      s.scroll??=new Map()
      s.scroll.set(node,node.scrollTop)
    }
    el.addEventListener('scroll',s.track,true)
    if(!s.menu)return
    s.leave=()=>hide(s)
    el.addEventListener('pointerover',hover,{passive:true})
    el.addEventListener('focusin',hover)
    el.addEventListener('pointerleave',s.leave)
    el.addEventListener('scroll',s.leave,true)
  }
  function detach(el,rim){
    const s=menus.get(el)
    if(!s)return
    bounds.unobserve(el)
    el.removeEventListener('scroll',s.track,true)
    close(el,s,rim)
    cancelAnimationFrame(s.raf)
    for(const a of active){
      const node=a.effect?.target
      if(node===el||node===s.root||node?.parentElement===el){
        a.cancel()
        active.delete(a)
      }
    }
    s.endNav?.()
    if(s.menu){
      el.removeEventListener('pointerover',hover)
      el.removeEventListener('focusin',hover)
      el.removeEventListener('pointerleave',s.leave)
      el.removeEventListener('scroll',s.leave,true)
      hide(s)
      for(const k of ['x','y','w','h'])s.root.style.removeProperty('--tg-row-'+k)
    }
    menus.delete(el)
  }
  function update(on,speed){
    if(on){
      timing=speeds[speed]
      document.body.setAttribute('data-tg-motion',speed)
    }
    if(on===enabled)return
    enabled=on
    if(on)document.addEventListener('pointerdown',mark,{passive:true,capture:true})
    else{
      for(const key of exits.keys())clearExit(key)
      document.body.removeAttribute('data-tg-motion')
      document.removeEventListener('pointerdown',mark,true)
      for(const s of menus.values())hide(s)
      for(const a of active)a.cancel()
      active.clear()
      anchor=null
    }
  }
  return {attach,detach,update,dispose(){update(false);for(const el of menus.keys())detach(el)}}
}

// Measure only our own controls. Text keeps its native size while the inset
// travels and stretches to fit the selected label, including at high DPI.
function Track({className,label,children,selection}){
  const lane=React.useRef(null)
  React.useLayoutEffect(()=>{
    const el=lane.current
    const measure=()=>{
      const current=el.querySelector('[aria-pressed="true"]')
      if(!current)return
      el.style.setProperty('--tg-pos',current.offsetLeft+'px')
      el.style.setProperty('--tg-span',current.offsetWidth+'px')
    }
    measure()
    const resize=new ResizeObserver(measure)
    resize.observe(el)
    return ()=>resize.disconnect()
  },[selection])
  return h('div',{ref:lane,role:'group','aria-label':label,className},children)
}
