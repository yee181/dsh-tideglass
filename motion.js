// Motion is decorative only. Never transform a column, the menu portal or an
// input, and never keep a dismissed menu around to finish an animation.
function mountMotion(){
  const active=new Set()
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
    if(!s.menu){
      // Modal panes are fixed-position ancestors. Move only their own light.
      if(el.getAttribute('role')==='dialog'){
        animate(el,[{opacity:.32},{opacity:1}],180,'ease-out')
      }
      return
    }
    const b=el.getBoundingClientRect()
    if(!b.width||!b.height)return
    const point=anchor&&performance.now()-anchor.time<850?anchor:null
    const sub=el.hasAttribute('data-submenu-layout')
    const cx=b.x+b.width*.5,cy=b.y+b.height*.5
    const dx=sub?-1:point?(point.x-cx)/b.width:0
    const dy=sub?0:point?(point.y-cy)/b.height:el.dataset.anchorSide==='top'?1:-1
    const side=Math.abs(dx)>Math.abs(dy)
    const clamp=v=>Math.max(.06,Math.min(.94,v+.5))
    const origin=(clamp(dx)*100)+'% '+(clamp(dy)*100)+'%'
    const x=side?Math.sign(dx)*7:0, y=side?0:Math.sign(dy)*7
    animate(s.root,[
      {transformOrigin:origin,transform:'translate('+x+'px,'+y+'px) scale('+(side?'.78,.90':'.91,.74')+')',opacity:.2},
      {transformOrigin:origin,transform:'translate(0,0) scale(1.012,1.025)',opacity:1,offset:.65},
      {transformOrigin:origin,transform:'none',opacity:1}
    ],300,'cubic-bezier(.22,.83,.25,1)')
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
    if(!r.height||r.height>125||r.top<b.top-1||r.bottom>b.bottom+1)return hide(s)
    const x=r.left-b.left,y=r.top-b.top
    // A slow start on every crossed row can leave the highlight a row or
    // more behind. Shorten only the tracking phase of a continuous sweep.
    const now=performance.now()
    s.root.toggleAttribute('data-tg-sweep',!!s.last&&now-s.changed<255*timing.duration)
    s.changed=now
    const css=s.root.style
    if(s.x!==x)css.setProperty('--tg-row-x',x+'px')
    if(s.y!==y)css.setProperty('--tg-row-y',y+'px')
    if(s.w!==r.width)css.setProperty('--tg-row-w',r.width+'px')
    if(s.h!==r.height)css.setProperty('--tg-row-h',r.height+'px')
    s.x=x;s.y=y;s.w=r.width;s.h=r.height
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
  function attach(el){
    if(!el.hasAttribute('data-menu-material')&&el.getAttribute('role')!=='dialog')return
    const s={menu:el.hasAttribute('data-menu-material'),root:el.firstElementChild}
    if(!s.root)return
    menus.set(el,s)
    if(el.dataset.shortcutModal==='settings')navLens(el,s)
    s.raf=requestAnimationFrame(()=>open(el,s))
    if(!s.menu)return
    s.leave=()=>hide(s)
    el.addEventListener('pointerover',hover,{passive:true})
    el.addEventListener('focusin',hover)
    el.addEventListener('pointerleave',s.leave)
    el.addEventListener('scroll',s.leave,true)
  }
  function detach(el){
    const s=menus.get(el)
    if(!s)return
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
