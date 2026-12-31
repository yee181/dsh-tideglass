// Optional art rebuild. The package builder uses the checked-in WebP files.
const {chromium}=require('playwright'), fs=require('node:fs'),path=require('node:path')
async function main(){
  const {render}=await import('./art.mjs')
  const browser=await chromium.launch({headless:true,executablePath:process.env.BROWSER_EXE||undefined,args:['--no-first-run','--disable-breakpad','--disable-background-networking','--disable-component-update']})
  try {
    const page=await browser.newPage()
    const dir=path.join(__dirname,'art')
    fs.mkdirSync(dir,{recursive:true})
    for(let variant=0;variant<4;variant++)for(let dark of [true,false]) {
      if(process.argv[2]!==undefined&&Number(process.argv[2])!==variant)continue
      const data=await page.evaluate(render,{variant,dark,width:2400})
      fs.writeFileSync(path.join(dir,variant+(dark?'d':'l')+'.webp'),Buffer.from(data,'base64'))
    }
  } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
