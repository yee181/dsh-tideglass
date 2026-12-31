// Original procedural wallpapers. This runs only when an artist regenerates the assets.
// This is the still texture sampled by both the wallpaper and WebGL lenses.
export function render({variant: v, dark, width: W}) {
  const c = document.createElement('canvas')
  const H = Math.round(W * .625)
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  const frame = ctx.createImageData(W, H)
  const {sin,cos,exp,abs,sqrt,min,max,pow,PI} = Math
  const ring = x => 1/(1 + x*x)
  const clamp = n => min(1,max(0,n))
  const smooth = t => (t=clamp(t), t*t*(3-2*t))
  const palettes = [
    ['051326','0a2a51','114bcc','00b6cf','78f5ff','ebf0ff','8580ff','ffc4a4'],
    ['1b102c','48234e','9d405b','fa8173','ffd897','ffeddb','ad7bff','ff9d60'],
    ['041c1e','004344','047867','8ebe76','e5feac','fffce3','54d6bd','ffde78'],
    ['12151d','252c3a','434b66','8197b4','ceddf7','fcfdff','b1aadb','ffe6d6']
  ]
  const morning = [
    ['edf6ff','c7e3fb','648ff1','59d1ec','affaef','ffffff','988dff','ffbd99'],
    ['fff7ef','fbddd5','ef8f91','ffb082','ffda98','fffffa','b196de','fff1d4'],
    ['f0f9f3','c2e8d9','52aeae','87d89a','e6ff97','ffffff','58c4d6','ffd399'],
    ['faf9fc','dae0e9','a4adc5','c7d5e7','e9f1fc','ffffff','b4a9d3','ffd9bc']
  ]
  const colors = (dark?palettes:morning)[v].map(h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)))
  let r,g,b,seed=3412
  function tint(k,t) {
    if(t<=.00001)return
    const w=colors[k], f=min(1,t)
    r+=(w[0]-r)*f; g+=(w[1]-g)*f; b+=(w[2]-b)*f
  }
  // A bent sheet. The back face is shaded separately; a narrow pair of caustics
  // traces the near edge. Facets spread towards the edge of the artboard.
  function ribbon(d,x,light,w,k,back) {
    const z=d/w, o=abs(z)
    if(o>3.6)return
    const glow=light*ring(4*z)
    tint(k, .36*glow + .11*light*ring(1.4*z))
    if(z>0) {
      tint(back, .88*ring(2.5*z)*(.55+.45*light))
      tint(k,light*.48*ring(5*(z-.32)))
      tint(0, .49*ring(15*(z-.28)))
      tint(4, light*.45*ring(13*(z-.20)))
      tint(6, .48*light*ring(22*(z-.11)))
      tint(7,light*.47*ring(52*(z-.054)))
      const t=.73+.23*sin(5*x+z*4)
      tint(5,light*.52*ring(84*(z-t))*.4+light*.8*ring(150*(z-.026)))
      tint(0,.46*ring(145*(z-.041)))
      tint(3,light*.65*ring(63*(z-.072)))
      if(z<.3) tint(4,light*.10*pow(.5+.5*cos(z*730+2*sin(x*32+z*110)),4)*smooth(1-z/.3))
    } else {
      tint(k,.45*glow)
      tint(4,light*.55*ring(26*z))
      tint(0,.7*ring(62*(z+.058)))
    }
    tint(4,light*.65*ring(115*z))
    tint(5,(.15+light)*ring(d*1000))
  }
  for(let i=0;i<W;i++){
    let x=i/W
    // Vary the silhouette as well as the material from one edition to another.
    const X=v===1?1-x:v===2?x+.06*sin(x*PI*2):x
    const a=.79-.36*X+.145*sin(X*5.5-1.95)
    const h=.32*sin(3.95*X-1.32)
    const b1=a+.115+.26*sin(4.8*X-1.05)
    const b2=1.11-.86*X+.24*sin(4.72*X-1.55)
    const b3=.07+.24*sin(5.3*X+.6)-.11*X
    const b4=.16+.35*sin(4.35*X+.9)-.22*X
    const rot=v===3?.25:0
    for(let j=0;j<H;j++){
      let y=j/H+(v===2?.115*cos(3.4*x):v===3?.21-x*.25:0)
      const u=X-.04*cos(4*y)
      const l=.48+.48*cos(8*X+6*y)
      r=colors[0][0];g=colors[0][1];b=colors[0][2]
      tint(1,.84*ring((y-.4-h*.6)*2.8))
      tint(2,.70*ring((u-.86)*3)*ring((y-.67)*3.4))
      tint(6,.58*ring((u-.31)*5)*ring((y-.08)*5))
      tint(3,.85*ring((u-.05)*4)*ring((y-.58)*5))
      tint(1,.58*ring(3*(y-a)))
      const top=.32+.68*ring(6*(X-.25))
      ribbon(b4-y,X,top*.52,.28,6,1)
      ribbon(b3-y,X,top,.26+.11*l,3,2)
      tint(2,.34*ring((y-b3+.084)*13))
      // At the crossing the two lower waves form a transparent rolled lip.
      const gl=.28+.64*ring((X-.93)*7)+.58*ring((X-.20)*8)
      ribbon(y-b2,X,gl,.34-.14*l,6,2)
      const wing = .32+.68*ring(4*(u-.28))
      ribbon(y-b1,X,wing*.85,.30+.15*cos(5*x),2,1)
      const z=y-a
      if(z>0){
        tint(0,.78*ring(z*2))
        tint(2,.79*ring(7*(z-.18-h*.25)))
        tint(3,.64*ring(10*(z-.24+.12*cos(X*6))))
        tint(1,.7*smooth(z*3.2))
      }
      ribbon(z,X,gl,.26+.13*sin(5*X),3,1)
      ribbon(y-.22-b2+.07*cos(4*X),X,.16+.66*l,.42,6,0)
      // Quiet area behind the empty-session title and controls.
      const dx=(x-.604)*2.8,dy=(j/H-.46)*4.2
      tint(0,(dark?.73:.72)*exp(-dx*dx-dy*dy))
      // Tide: one folded, iridescent ribbon stretches across the focal plane.
      // Leave the title on a quiet field and run the highlights through the
      // optical edges so a change of curvature is visible on a still scene.
      if(v===0){
        const arc=.502+.232*sin((x-.29)*5.95)+.016*cos(9*x)
        const f=y-arc
        const f2=f+.075*cos(x*5.4-1.64)-.022*sin(10*x)
        const sun=ring((x-.827)*7.8), flare=ring((x-.38)*12)
        const across=.6+.34*sin(9*x-1)
        tint(2,.62*ring(f*7))
        tint(3,.49*ring((f+.043)*17)*(.29+.71*flare))
        tint(6,.81*ring((f2-.044)*8)*(.28+.66*sun))
        tint(7,(dark?.77:.94)*sun*ring((f2+.024)*18))
        if(f>0){
          tint(0,.66*ring(f*21))
          tint(1,.66*ring((f-.044)*21))
          tint(3,.46*ring((f-.11)*19)*across)
          tint(4,.58*ring((f-.011)*125)*across)
        }
        if(f2>0)tint(0,.59*ring(f2*24))
        ribbon(f2,x,.36+.53*sun,.14+.08*across,6,1)
        const w=.64+.48*flare+.34*sun
        tint(4,w*.62*ring(f*51))
        tint(7,w*sun*ring(f*112))
        tint(5,w*.94*ring(f*415))
        tint(0,.83*ring((f-.004)*521))
        tint(6,.86*ring((f-.007)*637))
        tint(5,.74*ring((f2+.005)*420))
        tint(4,.67*ring((f2+.009)*312))
        tint(0,.70*ring((f2+.013)*270))
        // A second, distant lip and a warm sidelight on the far right.
        const high=y-.17-.18*cos(x*5.5+.3)
        tint(6,.39*ring(high*6))
        tint(7,.57*ring((x-.958)*7)*ring((y-.23)*6))
        tint(4,.38*ring(high*103)*smooth((.55-x)*4))
        tint(0,(dark?.51:.56)*exp(-dx*dx*1.6-(y-.415)**2*87))
      }
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const n=((seed/4294967296)-.5)*3.8
      const p=(j*W+i)*4
      frame.data[p]=r+n;frame.data[p+1]=g+n;frame.data[p+2]=b+n;frame.data[p+3]=255
    }
  }
  ctx.putImageData(frame,0,0)
  return c.toDataURL('image/webp',.921).split(',')[1]
}
