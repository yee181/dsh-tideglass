const h=React.createElement
function WaveIcon({size=18}){
  return h('svg',{width:size,height:size,viewBox:'0 0 32 32',fill:'none',stroke:'currentColor',strokeWidth:2.1,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
    h('path',{d:'M3 16C9 15 13 9 17 2C19 8 26 12 28 17C32 28 17 33 9 27M3 22C11 23 15 15 21 15Q28 14 29 21M9 27C18 28 21 17 28 21'}))
}
function mark(name){
  const paths={
    light:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0',
    dark:'M20.7 14a9 9 0 1 1-10.8-10.7A8 8 0 0 0 20.7 14Z',
    system:'M4 4h16a2 2 0 0 1 2 2v10H2V6a2 2 0 0 1 2-2M12 16v4m-4 0h8',
    reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',check:'M4 12l5 5L20 6',upload:'M3 15v5h18v-5M12 16V3M6 9l6-6 6 6',
    arrow:'M12 20V4M5 11l7-7 7 7'
  }
  return h('svg',{viewBox:'0 0 24 24',width:16,height:16,fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:paths[name]}))
}
function btn(label,onClick,cls='',props={}){
  return h('button',{type:'button',onClick,className:'tg-btn '+cls,...props},label)
}
function segments(choices,selected,onSelect,label){
  return h(Track,{label,selection:selected,className:'tg-segments'},choices.map(([id,title,icon])=>btn(
    h(React.Fragment,null,icon&&mark(icon),title),()=>onSelect(id),'',{'aria-pressed':selected===id,key:id})))
}
function ColorField({title,value,change}){
  const [draft,setDraft]=React.useState(value)
  React.useEffect(()=>setDraft(value),[value])
  const commit=()=>{
    const v=draft.trim().replace(/^#?/,'#')
    if(HEX.test(v)){
      setDraft(v.toLowerCase())
      if(v.toLowerCase()!==value.toLowerCase())change(v.toLowerCase())
    } else setDraft(value)
  }
  return h('div',{className:'tg-color'},
    h('label',{style:{background:value},title},h('input',{type:'color','aria-label':title,value,onChange:e=>change(e.target.value)})),
    h('input',{type:'text',value:draft,'aria-label':title+'色值',spellCheck:false,maxLength:7,
      onChange:e=>setDraft(e.target.value),onBlur:commit,onKeyDown:e=>{
        if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}
        if(e.key==='Escape'){setDraft(value);e.stopPropagation()}
      }}))
}
function makePanel(api){
  const modes=[['light','浅色','light'],['dark','深色','dark'],['system','跟随系统','system']]
  const tempos=Object.entries(speeds).map(([id,item])=>[id,item.label])
  const looks=[
    ['清透海湾',0,{input:81,sidebar:58,popup:55,blur:4,edge:93,clarity:96,shadePower:32,shadeSize:30,shadeY:8}],
    ['暮色暖光',1,{material:'frost',blur:24,sidebar:40,input:54,shadePower:64,shadeSize:56,shadeY:18}],
    ['竹影轻盈',2,{popup:36,newStyle:'liquid',newOpacity:60,subStyle:'frost',subOpacity:29,speed:'balanced',shadeY:7,shadeSize:24}],
    ['月白静读',3,{material:'plain',wallpaper:'none',motion:false,shade:false,chat:0}]
  ].map(([name,i,patch])=>({name,config:parseConfig({preset:i,light:presets[i].light,dark:presets[i].dark,...patch})}))
  return function TidePanel(){
    React.useSyncExternalStore(api.listen,api.current)
    const [tab,select]=React.useState('color')
    const [confirm,ask]=React.useState(false)
    const [error,showError]=React.useState('')
    const [busy,setBusy]=React.useState(false)
    const [draft,nameLook]=React.useState('')
    const [pending,setPending]=React.useState(null)
    const file=React.useRef(null),folder=React.useRef(null)
    const [items,setItems]=React.useState([])
    const c=api.cfg,mode=api.mode,active=api.snapshot.preference
    const pic=api.wall(mode),wall=c.wallpaper
    function slider(id,label,suffix='%',cap=fields[id][1]){
      const [min]=fields[id],max=cap,value=Math.min(c[id],max)
      return h('label',{className:'tg-slider',key:id},h('span',null,label),
        h('input',{type:'range',min,max,value,'aria-label':label,'aria-valuetext':value+suffix,
          style:{'--tg-level':((value-min)/(max-min)*100)+'%'},onChange:e=>api.update({[id]:Number(e.target.value)})}),
        h('output',null,value+suffix))
    }
    function switcher(id,label){
      return btn(h('span',null),()=>api.update({[id]:!c[id]}),'tg-switch',{role:'switch','aria-checked':c[id],'aria-label':label,title:label})
    }
    function tile(title,image,onClick,selected,key){
      return btn(h(React.Fragment,null,h('span',{className:image?'tg-art':'tg-art tg-reading',style:{backgroundImage:image?'url("'+image+'")':'none'}},selected&&h('b',null,mark('check'))),title),
        onClick,'tg-tile',{key,'aria-pressed':selected})
    }
    const changed=JSON.stringify([c.light,c.dark])!==JSON.stringify([presets[c.preset].light,presets[c.preset].dark])
    function colors(){
      return h(React.Fragment,null,
        h('div',{className:'tg-tiles'},presets.map((v,i)=>tile(v.name,art[i][mode],
          ()=>api.update({preset:i,light:v.light,dark:v.dark}),i===c.preset,i))),
        h('div',{className:'tg-table'},
          h('span',null,changed?'自定义':'双模式'),h('span',null,'界面底色'),h('span',null,'强调色'),
          ['light','dark'].map((k,i)=>h(React.Fragment,{key:k},h('strong',null,mark(k),modes[i][1]),
            c[k].map((v,j)=>h(ColorField,{key:j,title:modes[i][1]+(j?'强调色':'底色'),value:v,change:hex=>{
              const pair=[...c[k]];pair[j]=hex;api.update({[k]:pair})
            }}))))),
        h('p',null,'点击色块取色，或输入十六进制色值。对比度不足时自动调整显示亮度。'))
    }
    function glass(){
      return h(React.Fragment,null,
        h('div',{className:'tg-row'},'材质',segments([['liquid','液态玻璃'],['frost','磨砂'],['plain','实色']],c.material,material=>api.update({material}),'材质')),
        c.material==='liquid'&&h(React.Fragment,null,
          h('div',{className:'tg-row'},'交互动效与指针高光',switcher('motion','交互动效与指针高光')),
          c.motion&&h('div',{className:'tg-row'},'动画速度',segments(tempos,c.speed,speed=>api.update({speed}),'动画速度'))),
        c.material!=='plain'?h(React.Fragment,null,
          c.material==='liquid'&&slider('clarity','玻璃清透度'),
          slider('edge',c.material==='liquid'?'边缘折射':'边缘高光'),slider('blur','磨砂半径',' px'),
          slider('sidebar','侧栏透明度','%',isLocal(wall)?28:80),slider('input','输入框透明度','%',isLocal(wall)?21:85),
          slider('popup','菜单与弹窗透明度','%',isLocal(wall)?25:62)):
          h('p',null,'全局实色下仍可单独设置二级菜单和新会话按钮。'),
        slider('chat','聊天区透明度','%',isLocal(wall)?18:35),
        h('p',null,isLocal(wall)?'使用本地壁纸时会限制透明度，确保文字清晰。':'聊天区透明度在有消息的会话中生效。菜单和弹窗会额外虚化背后的文字。'))
    }
    function details(){
      const variant=(label,key,opacity,max)=>h(React.Fragment,{key},
        h('div',{className:'tg-row'},label,segments([['auto','跟随'],['liquid','液态玻璃'],['frost','磨砂'],['plain','实色']],c[key],v=>api.update({[key]:v}),label+'材质')),
        resolveStyle(c,key)!=='plain'&&(key!=='subStyle'||c[key]!=='auto')&&slider(opacity,label+'透明度','%',max))
      return h(React.Fragment,null,
        variant('二级菜单','subStyle','subOpacity',isLocal(wall)?25:75),
        variant('新会话按钮','newStyle','newOpacity',isLocal(wall)?28:90),
        variant('发送按钮','sendStyle','sendOpacity',isLocal(wall)?30:80),
        h('p',null,'跟随全局材质时，二级菜单也同步菜单透明度。新会话仅调整侧栏按钮。'),
        h('div',{className:'tg-row tg-divider'},'投影',switcher('shade','启用投影')),
        c.shade&&h(React.Fragment,null,slider('shadePower','阴影浓度'),slider('shadeSize','模糊半径',' px'),slider('shadeY','垂直偏移',' px')),
        h('p',null,'投影作用于菜单、弹窗、输入框和按钮。关闭后仍保留玻璃边缘的高光。'))
    }
    function library(){
      const name=draft.trim()
      const same=x=>JSON.stringify(parseConfig(c))===JSON.stringify(x.config)
      const use=x=>{
        if(x.config.wallpaper==='live'&&!api.media){showError('请先导入动态壁纸。');return}
        if(x.config.wallpaper==='photo'&&!api.photo){showError('这套预设需要本地壁纸，请先选择图片。');return}
        api.update(x.config);showError('');setPending(null)
      }
      const save=()=>{
        if(!name)return
        if(api.saved.some(x=>x.name===name))return setPending({name,action:'覆盖'})
        if(api.saveLooks([...api.saved,{name,config:parseConfig(c)}])){nameLook('');setPending(null)}
      }
      const commit=()=>{
        const next=pending.action==='删除'?api.saved.filter(x=>x.name!==pending.name):
          api.saved.map(x=>x.name===pending.name?{name:x.name,config:parseConfig(c)}:x)
        if(api.saveLooks(next)){setPending(null);nameLook('')}
      }
      return h(React.Fragment,null,
        h('div',{className:'tg-tiles tg-looks'},looks.map(x=>tile(x.name,x.config.wallpaper==='none'?'':art[x.config.preset][mode],()=>use(x),same(x),x.name))),
        h('div',{className:'tg-save'},
          h('input',{type:'text',value:draft,maxLength:28,placeholder:'为当前外观命名','aria-label':'预设名称',onChange:e=>{nameLook(e.target.value);setPending(null)},onKeyDown:e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing){e.preventDefault();save()}}}),
          btn('保存当前预设',save,'tg-action',{disabled:!name})),
        pending&&h('div',{className:'tg-confirm'},h('span',null,pending.action+'「'+pending.name+'」？'),
          btn('取消',()=>setPending(null),'tg-link'),btn(pending.action,commit,'tg-action')),
        api.saved.map(x=>h('div',{className:'tg-saved',key:x.name},
          h('i',{style:{background:x.config[mode][1]}}),h('strong',null,x.name),
          btn(same(x)?'已应用':'应用',()=>use(x),'tg-action',{disabled:same(x)}),
          btn('删除',()=>setPending({name:x.name,action:'删除'}),'tg-link'))),
        h('p',null,'保存明暗配色、材质、动效、阴影与壁纸设置。所有预设共享当前导入的本地图片和动态壁纸。恢复默认不会删除预设。'))
    }
    function wallpaper(){
      async function run(task){
        showError('');setBusy(true)
        try{await task()}catch(err){showError(err.message)}finally{setBusy(false)}
      }
      function choose(e){
        const input=e.currentTarget,files=Array.from(input.files)
        input.value=''
        if(!files.length)return
        if(input===folder.current)return run(async()=>setItems(await workshop(files)))
        useFile(files[0],files[0].name)
      }
      function useFile(f,name,project,preview){
        run(async()=>{
          if(project||/\.pkg$/i.test(f.name)||f.type.startsWith('video/')||f.type==='image/gif')await api.setMedia(f,name,project,preview)
          else await api.upload(f)
          setItems([])
        })
      }
      return h(React.Fragment,null,
        h('div',{className:'tg-row'},segments([['auto','随配色'],['none','纯色'],...(api.photo?[['photo','图片']]:[]),...(api.media?[['live','动态']]:[])],wall,v=>api.update({wallpaper:v}),'壁纸来源'),
          h('input',{hidden:true,ref:file,type:'file',accept:'image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,.pkg',onChange:choose}),
          btn(h(React.Fragment,null,mark('upload'),busy?'正在处理':'图片或视频'),()=>file.current.click(),'tg-action',{disabled:busy})),
        h('div',{className:'tg-row tg-import'},
          h('div',null,h('strong',null,'Wallpaper Engine'),h('p',null,'选择作品文件夹或工坊 431960 目录')),
          h('input',{hidden:true,ref:folder,type:'file',webkitdirectory:'',onChange:choose}),
          btn('浏览工坊文件夹',()=>folder.current.click(),'tg-action',{disabled:busy})),
        items.length>0&&h('div',{className:'tg-workshop'},
          btn('收起作品列表',()=>setItems([]),'tg-link'),
          items.map(({file,kind,title,preview,project},i)=>btn(h(React.Fragment,null,h(Artwork,{file:preview}),h('span',null,title),h('small',null,kind)),()=>useFile(file,kind+' · '+title,project,preview),'tg-project',{key:i,disabled:busy}))),
        api.media&&h('div',{className:'tg-row tg-import'},
          h('span',{title:api.media.title},api.media.title,h('p',null,api.media.scene?'WebGL 2 · 实时渲染':api.media.width+' × '+api.media.height)),
          wall==='live'&&btn(c.paused?'继续播放':'暂停播放',()=>api.update({paused:!c.paused}),'tg-action'),
          btn('移除动态壁纸',()=>run(()=>api.setMedia(null)),'tg-link',{disabled:busy})),
        wall==='live'&&api.media?.scene&&slider('sceneFps','场景帧率',' fps'),
        h('p',{className:'tg-help'},'支持 scene.pkg、MP4、WebM（≤256 MB）和 GIF（≤32 MB）。场景不执行脚本，Web 作品仅读取预览。导入新动态壁纸会替换旧副本。'),
        h('div',{className:'tg-tiles'},presets.map((s,i)=>tile(s.name,art[i][mode],()=>api.update({wallpaper:String(i)}),wall===String(i),i))),
        wall!=='none'&&h(React.Fragment,null,slider('wall','壁纸可见度'),slider('soften','背景虚化',' px'),slider('zoom','画面缩放'),slider('posX','水平位置'),slider('posY','垂直位置')),
        api.photo&&btn('移除本地壁纸',()=>{api.forgetPhoto();showError('')},'tg-link'),
        h('p',null,'支持 JPG、PNG、WebP 和 AVIF。图片和动态壁纸各保留一份本地副本。'))
    }
    const preset=presets[c.preset].name
    return h('div',{className:'tg-panel','data-tg-panel':''},
      h('div',{className:'tg-top'},h('h2',null,h(WaveIcon,{size:22}),'汐光'),
        btn(h(React.Fragment,null,mark('reset'),'恢复默认'),()=>ask(true),'tg-link'),switcher('enabled','启用汐光')),
      confirm&&h('div',{className:'tg-confirm'},h('span',null,'恢复汐光默认外观？已导入的壁纸会保留。'),
        btn('取消',()=>ask(false),'tg-link'),btn('恢复',()=>{api.update(defaults);ask(false);showError('')},'tg-action')),
      (error||api.warning)&&h('p',{role:'alert'},error||api.warning),
      c.enabled?h(React.Fragment,null,
        h('div',{className:'tg-preview'},
          h('div',{className:'tg-panorama',style:{backgroundImage:pic?'url("'+pic+'")':'none'}}),
          h('div',{className:'tg-lens-preview'},h('div',null,h('strong',null,preset,changed?' · 自定义':''),h('span',null,mode==='dark'?'深色':'浅色','  /  ',{liquid:'液态玻璃',frost:'磨砂',plain:'实色'}[c.material])),h('i',null,mark('arrow')))),
        h('div',{className:'tg-row tg-mode'},'外观',segments(modes,active,api.setMode,'DSH 外观')),
        h(Track,{className:'tg-tabs',label:'主题选项',selection:tab},[['color','配色'],['glass','材质'],['details','局部与阴影'],['wall','壁纸'],['looks','预设']].map(([k,title])=>btn(title,()=>{select(k);setPending(null);showError('')},'',{'aria-pressed':tab===k,key:k}))),
        ({color:colors,glass,wall:wallpaper,details,looks:library})[tab]()
      ):h('p',null,'正在使用 DSH 原生外观。重新开启即可恢复汐光。'),
      h('p',null,'仅在 Windows 版 DSH 0.4.0-rc.2 上进行过实机测试，其他版本需自行验证。'))
  }
}
