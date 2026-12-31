// Runs only inside the opaque-origin scene frame. No host DOM or DSH APIs.
addEventListener('message',async function init(event){
  if(event.source!==parent||!event.ports[0])return
  removeEventListener('message',init)
  const port=event.ports[0]
  let player,paused=false,fps=24
  port.onmessage=({data})=>{
    if(data.xy){player?.pushPointer(...data.xy,0);return}
    paused=data.paused
    fps=data.fps
    if(!player)return
    player.setFps(fps)
    if(paused)player.pause()
    else player.resume()
  }
  const error=e=>port.postMessage({error:String(e?.message||e).slice(0,150)})
  try{
    const {blob,project}=event.data
    player=await WebWallGL.mount(document.getElementById('scene'),{
      source:WebWallGL.fileSource(blob,project),fit:'cover',scriptTrust:'off',
      localAssets:'off',volume:0,fps,renderDpr:Math.min(1,1920/Math.max(innerWidth,innerHeight)),
      autoplay:true,autoRecover:true,onError:error
    })
    player.setFps(fps)
    if(paused)player.pause()
    port.postMessage({ready:true})
    addEventListener('pagehide',()=>player.destroy(),{once:true})
  }catch(e){error(e)}
})
