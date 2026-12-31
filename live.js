// Keep one local media copy. Never run workshop HTML or open external URLs.
async function workshop(files){
  const paths=new Map(files.map(f=>[f.webkitRelativePath,f]))
  const entries=[]
  for(const [path,meta] of paths){
    if(!/^[^/]+\/(?:\d+\/)?project\.json$/i.test(path)||meta.size>2*1024*1024)continue
    let info
    try{info=JSON.parse((await meta.text()).replace(/^\uFEFF/,''))}catch{continue}
    const base=path.slice(0,-'project.json'.length)
    const movie=String(info?.type).toLowerCase()==='video'&&paths.get(base+info.file)
    const preview=paths.get(base+info?.preview)
    const scene=String(info?.type).toLowerCase()==='scene'&&paths.get(base+'scene.pkg')
    if(scene){
      entries.push({file:scene,project:info,preview:preview?.type.startsWith('image/')?preview:null,kind:'实时场景',title:String(info.title||base.split('/').at(-2)).slice(0,90)})
      continue
    }
    const file=movie||preview
    if(!file||!/^video\/(mp4|webm)$|^image\/(gif|jpeg|webp|png)$/.test(file.type))continue
    const kind=movie?'工坊视频':file.type==='image/gif'?'动态预览':'静态预览'
    entries.push({file,kind,preview:preview?.type.startsWith('image/')?preview:null,title:String(info.title||base.split('/').at(-2)).slice(0,90)})
  }
  if(!entries.length)throw Error('请选择含 project.json 的作品文件夹或 431960 目录。需要视频或预览图。')
  return entries
}
async function mediaStore(value){
  const db=await new Promise((resolve,reject)=>{
    const open=indexedDB.open(ID+'-wall',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('media')
    open.onsuccess=()=>resolve(open.result)
    open.onerror=()=>reject(open.error)
  })
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('media',value===undefined?'readonly':'readwrite')
      const store=tx.objectStore('media')
      const op=value===undefined?store.get(1):value===null?store.delete(1):store.put(value,1)
      tx.oncomplete=()=>resolve(op.result)
      tx.onabort=()=>reject(tx.error)
    })
  }finally{db.close()}
}
async function prepareMedia(file,title){
  if(!/^(video\/(mp4|webm)|image\/gif)$/.test(file.type))throw Error('请选择 MP4、WebM 或 GIF。')
  if(!file.size||file.size>(file.type==='image/gif'?32:256)*1024*1024)throw Error('视频上限 256 MB，GIF 上限 32 MB，文件不能为空。')
  const video=file.type!=='image/gif'
  const el=document.createElement(video?'video':'img')
  const url=URL.createObjectURL(file)
  let timer
  try{
    await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('解码超时，请尝试其他文件。')),15000)
      el.onerror=()=>reject(Error('无法播放该文件，请尝试 WebM VP9 或 MP4 H.264。'))
      if(video){el.muted=true;el.onloadeddata=resolve}else el.onload=resolve
      el.src=url
    })
    const w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight
    if(!w||!h||w*h>4096*2160)throw Error('请使用 4K 或更低分辨率的壁纸。')
    const canvas=document.createElement('canvas'),scale=Math.min(1,960/Math.max(w,h))
    canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
    canvas.getContext('2d').drawImage(el,0,0,canvas.width,canvas.height)
    return {blob:file.slice(0,file.size,file.type),title,width:w,height:h,poster:canvas.toDataURL('image/webp',.86)}
  }finally{
    clearTimeout(timer);el.onerror=null;el.removeAttribute('src');if(video)el.load();URL.revokeObjectURL(url)
  }
}
function Artwork({file}){
  const ref=React.useRef(null)
  React.useEffect(()=>{
    if(!file)return
    const url=URL.createObjectURL(file)
    ref.current.src=url
    return ()=>URL.revokeObjectURL(url)
  },[file])
  return file?React.createElement('img',{ref,alt:'',loading:'lazy'}):null
}
function attachScene(frame,record,fail){
  const {port1,port2}=new MessageChannel()
  let stopped=false,last=0,closed=false
  const timer=setTimeout(()=>error('场景加载超时'),45000)
  function error(reason){
    if(!closed)fail('无法渲染此场景。'+reason)
  }
  port1.onmessage=({data})=>{
    if(data.error)return error(data.error)
    if(data.ready){
      clearTimeout(timer)
      frame.dataset.ready='true'
    }
  }
  frame.setAttribute('sandbox','allow-scripts')
  frame.tabIndex=-1
  frame.onload=()=>{
    if(closed)return
    frame.onload=null
    frame.contentWindow.postMessage({blob:record.blob,project:record.project},'*',[port2])
  }
  frame.srcdoc=sceneDocument
  function move(e){
    if(stopped||!frame.dataset.ready||e.timeStamp-last<32)return
    last=e.timeStamp
    const r=frame.getBoundingClientRect()
    if(r.width&&r.height)port1.postMessage({xy:[(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height]})
  }
  window.addEventListener('pointermove',move,{passive:true})
  return {
    update(paused,fps){stopped=paused;port1.postMessage({paused,fps})},
    dispose(){
      closed=true;clearTimeout(timer);frame.onload=null
      port1.close();port2.close()
      window.removeEventListener('pointermove',move)
    }
  }
}
async function prepareScene(file,title,project,preview){
  if(!file.size||file.size>256*1024*1024)throw Error('场景包不能超过 256 MB。')
  if(await file.slice(4,8).text()!=='PKGV')throw Error('请选择有效的 Wallpaper Engine 场景包。')
  let poster=''
  if(preview&&preview.size<16*1024*1024){
    try{poster=preview.type==='image/gif'?(await prepareMedia(preview,title)).poster:await readPhoto(preview)}
    catch{ /* The embedded scene does not require a workshop thumbnail. */ }
  }
  return {scene:true,title,blob:file.slice(),project,poster}
}
function liveLayer(fail){
  let el,url,record,paused,scene,fps
  const observer=new MutationObserver(place)
  function place(){
    const root=document.querySelector('[data-plugin="@deepseek-ai/dsh-client-ui-layout"][data-slot="root"] > div:has(> [data-shell-bottom])')
    if(root&&el&&el.parentNode!==root)root.prepend(el)
    if(root)observer.disconnect()
  }
  function playback(){
    if(!el)return
    const stop=paused||document.hidden
    if(scene)return scene.update(stop,fps)
    if(el.tagName==='IMG'){
      const src=stop?record.poster:url
      if(el.src!==src)el.src=src
    }else if(stop)el.pause()
    else if(el.paused){
      const active=el
      el.play().catch(e=>{if(active===el&&e.name!=='AbortError')fail()})
    }
  }
  function clear(){
    observer.disconnect()
    if(!el)return
    document.removeEventListener('visibilitychange',playback)
    scene?.dispose();scene=null
    el.onerror=null;el.remove();el.removeAttribute('src')
    if(el.tagName==='VIDEO')el.load()
    if(url)URL.revokeObjectURL(url)
    url=el=record=null
  }
  function set(next,stop,rate){
    fps=rate
    paused=stop
    if(next!==record){
      clear()
      if(!next)return
      record=next
      const gif=next.blob.type==='image/gif'
      el=document.createElement(next.scene?'iframe':gif?'img':'video')
      el.className='tg-live';el.setAttribute('aria-hidden','true')
      el.onerror=()=>fail()
      if(next.scene)scene=attachScene(el,next,fail)
      else url=URL.createObjectURL(next.blob)
      if(!gif&&!next.scene){
        el.muted=true;el.loop=true;el.playsInline=true;el.disablePictureInPicture=true
        el.poster=next.poster;el.src=url
      }
      observer.observe(document.body,{childList:true,subtree:true});place()
      document.addEventListener('visibilitychange',playback)
    }
    playback()
  }
  return {set,clear}
}
