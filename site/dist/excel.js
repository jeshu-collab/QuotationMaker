// Populate the original styled cells and cache values for non-calculating viewers.
async function workbook(fields, items, transport, tax, sections) {
  const zip = await JSZip.loadAsync(template.data, {base64:true})
  const path = 'xl/worksheets/sheet1.xml'
  const xml = new DOMParser().parseFromString(await zip.file(path).async('string'),'application/xml')
  const node = tag => xml.createElementNS(xml.documentElement.namespaceURI,tag)
  const row = n => xml.querySelector('row[r="'+n+'"]')
  const extra = items.length-20
  function move(line,n) {
    line.setAttribute('r',n)
    for(const cell of line.children) cell.setAttribute('r',cell.getAttribute('r').replace(/\d+$/,n))
  }
  const summary = [47,48,49,50].map(row)
  const footer = [51,52,53,54,55].map(row)
  const data = xml.querySelector('sheetData')
  const merges = xml.querySelector('mergeCells')
  for(const line of footer) line.remove()
  for(const merge of [...merges.children]){
    if(/^B5[1-5]:/.test(merge.getAttribute('ref'))) merge.remove()
  }
  const last = row(46)
  for(let n=46;n>46+extra;n--) row(n).remove()
  for(let i=1;i<=extra;i++){
    const copy=last.cloneNode(true)
    move(copy,46+i)
    data.insertBefore(copy,summary[0])
  }
  summary.forEach((line,i)=>move(line,47+i+extra))
  let bottom=50+extra
  function append(style,text){
    const line=footer[style].cloneNode(true)
    move(line,++bottom)
    const lines=Math.ceil(text.length/125)
    line.setAttribute('ht',Math.max(Number(line.getAttribute('ht')),lines*34))
    data.appendChild(line)
    const merge=node('mergeCell')
    merge.setAttribute('ref','B'+bottom+':K'+bottom)
    merges.appendChild(merge)
    fields['B'+bottom]=text
  }
  sections.forEach((lines,index)=>{
    if(!lines.length) return
    append(index*2,index?'TERMS AND CONDITIONS':'SPECIFICATIONS')
    lines.forEach((text,i)=>append(index*2+1,(i+1)+'. '+text))
  })
  append(4,'THANKING YOU AND WE ASSURE YOU OF OUR BEST PRODUCT, BEST PRICE AND BEST SERVICE AT ALL TIME')
  merges.setAttribute('count',merges.children.length)
  xml.querySelector('dimension').setAttribute('ref','B2:K'+bottom)
  const meta = 'xl/workbook.xml'
  zip.file(meta,(await zip.file(meta).async('string')).replace('$L$55',()=>'$L$'+bottom))
  const cells = new Map([...xml.getElementsByTagName('c')].map(c=>[c.getAttribute('r'),c]))
  function put(ref,value,formula) {
    const c = cells.get(ref)
    if(!c) throw Error('Missing template cell '+ref)
    c.replaceChildren()
    function add(parent,tag,text) {
      const element=node(tag)
      if(text!=null) element.textContent=text
      parent.appendChild(element)
      return element
    }
    if(typeof value==='string') {
      c.setAttribute('t','inlineStr')
      add(add(c,'is'),'t',value.toUpperCase())
    } else {
      c.setAttribute('t','n')
      if(formula) add(c,'f',formula)
      add(c,'v',value)
    }
  }
  for(const [ref,value] of Object.entries(fields)) put(ref,value)
  let area=0, sum=0
  items.forEach(({floor,spec,code,width,height,qty,flat,manual,price,sft,amount},index)=>{
    const n=27+index
    ;[index+1,floor,spec,code,width,height,qty].forEach((v,i)=>put('BCDEFGH'[i]+n,v))
    put('I'+n,sft,flat||manual?null:`G${n}*F${n}/90000*H${n}`)
    put('J'+n,price)
    put('K'+n,amount,(flat?'H':'I')+n+'*J'+n)
    area+=sft
    sum+=amount
  })
  const end=47+extra
  put('I'+end,area,`SUM(I27:I${end-1})`)
  put('K'+end,sum,`SUM(K27:K${end-1})`)
  put('K'+(end+1),transport)
  const gst=tax??Math.round((sum*0.18+Number.EPSILON)*100)/100
  put('K'+(end+2),gst,tax===null?`ROUND(K${end}*18%,2)`:null)
  put('K'+(end+3),sum+transport+gst,`SUM(K${end}:K${end+2})`)
  zip.file(path,new XMLSerializer().serializeToString(xml))
  return zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
