// These third-party assets contain no user, company or quotation data.
const fs=require('node:fs')
for(const name of ['pdfmake.min.js','vfs_fonts.js']){
  fs.copyFileSync('node_modules/pdfmake/build/'+name,'public/'+name)
}
