// Only the authenticated function serves the quotation form and workbook.
const fs=require('node:fs')
const path=require('node:path')
const read=name=>fs.readFileSync(path.join(process.cwd(),'site/dist',name),'utf8')
module.exports=function page(){
  const asset=JSON.parse(process.env.QUOTE_TEMPLATE)
  return read('index.html')
    .replace('</html>', '<script>window.addEventListener("pageshow",e=>{if(e.persisted) location.reload()})</script></html>')
    .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
    .replace('</button></div></header>',`</button>
      <form class="signout" method="post" action="/api/quote"><button name="action" value="logout">Sign out</button></form></div></header>`)
    .replace(/<script src="([^"]+)"><\/script>/g,(_,name)=>{
      if(name==='pdfmake.min.js'||name==='vfs_fonts.js') return '<script src="/'+name+'"></script>'
      const code=name==='template.js'?'const template = '+JSON.stringify(asset).replaceAll('<','\\u003c')+';':read(name)
      return '<script>'+code+'</script>'
    })
}
