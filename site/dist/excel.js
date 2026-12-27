function columnName(index){
  let name=''
  while(index>0){
    index--
    name=String.fromCharCode(65+index%26)+name
    index=Math.floor(index/26)
  }
  return name
}

// Populate the original styled cells and cache values for non-calculating viewers.
async function workbook(fields, items, transport, tax, sections, layout) {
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
  // Preserve the template's ten-column letterhead. When fewer item columns
  // remain, let the description span the spare cells. Extend wide quotes.
  const end=47+extra
  const count=Math.max(10,layout.length)
  const right=columnName(count+1)
  const spread=layout.some(c=>c.key==='spec')?'spec':layout[0].key
  const positions={}
  let offset=2
  for(const c of layout){
    c.span=c.key===spread?count-layout.length+1:1
    c.start=offset
    positions[c.key]=columnName(offset)
    offset+=c.span
  }
  const colNodes=xml.querySelector('cols')
  const widths=Array.from(colNodes.children,c=>Number(c.getAttribute('width')))
  const original=['serial','floor','spec','code','width','height','qty','sft','price','amount']
  if(layout.length!==10 || layout.some((c,i)=>c.key!==original[i])){
    const sizes=layout.flatMap(c=>Array(c.span).fill(Math.max(18,(widths[original.indexOf(c.key)]||28)/c.span)))
    // Keep the label and total cells wide enough regardless of item order.
    for(const [i,min] of [[0,19],[5,20],[count-2,29],[count-1,34]]) sizes[i]=Math.max(sizes[i],min)
    const total=sizes.reduce((a,b)=>a+b,0)
    colNodes.replaceChildren()
    sizes.forEach((size,i)=>{
      const col=node('col')
      col.setAttribute('min',i+2)
      col.setAttribute('max',i+2)
      col.setAttribute('width',size*285/total)
      col.setAttribute('customWidth','1')
      colNodes.appendChild(col)
    })
  }
  if(count>10){
    for(const merge of merges.children){
      const ref=merge.getAttribute('ref')
      merge.setAttribute('ref',ref.replace(':K',':'+right).replace(':I25',':'+columnName(count-1)+'25'))
    }
    for(const line of summary){
      for(const cell of line.children){
        const ref=cell.getAttribute('r')
        if(/^[H-K]/.test(ref)) cell.setAttribute('r',columnName(ref.charCodeAt(0)-64+count-10)+line.getAttribute('r'))
      }
    }
  }
  const header=row(26)
  const prototype=row(27)
  const samples=[header,prototype].map(line=>Object.fromEntries(original.map((key,i)=>[key,line.children[i]])))
  const lines=Array.from(data.children).filter(line=>{
    const n=Number(line.getAttribute('r'))
    return n>=26 && n<end
  })
  for(const line of lines){
    const n=Number(line.getAttribute('r'))
    const sample=samples[n===26?0:1]
    line.replaceChildren()
    let height=Number(line.getAttribute('ht'))
    for(const c of layout){
      const cell=(sample[c.key]||sample.spec).cloneNode(false)
      const ref=positions[c.key]+n
      cell.setAttribute('r',ref)
      line.appendChild(cell)
      if(c.span>1){
        const merge=node('mergeCell')
        merge.setAttribute('ref',ref+':'+columnName(c.start+c.span-1)+n)
        merges.appendChild(merge)
      }
      if(n===26){
        const width=Number(colNodes.children[c.start-2].getAttribute('width'))*c.span
        height=Math.max(height,26*Math.ceil(c.label.length*1.9/width))
      }
    }
    line.setAttribute('ht',height)
  }
  merges.setAttribute('count',merges.children.length)
  xml.querySelector('dimension').setAttribute('ref','B1:'+right+bottom)
  const meta = 'xl/workbook.xml'
  zip.file(meta,(await zip.file(meta).async('string')).replace('$L$55',()=>'$'+columnName(count+2)+'$'+bottom))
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
  for(const c of layout) put(positions[c.key]+'26',c.label)
  let area=0, sum=0
  const areaExpressions=[],amountExpressions=[]
  items.forEach((item,index)=>{
    const n=27+index
    const values={...item,...item.custom,serial:index+1,pricing:item.flat?'FLAT':'PER SFT'}
    // Removed inputs remain numeric constants, never stale cell addresses.
    const ref=key=>positions[key]?positions[key]+n:String(Number(values[key]))
    const areaFormula=item.flat||item.manual?null:ref('height')+'*'+ref('width')+'/90000*'+ref('qty')
    const basis=item.flat?ref('qty'):positions.sft?ref('sft'):(areaFormula||ref('sft'))
    const amountFormula=basis+'*'+ref('price')
    for(const {key} of layout){
      const formula=key==='sft'?areaFormula:key==='amount'?amountFormula:null
      put(positions[key]+n,values[key]??'',formula)
    }
    areaExpressions.push(areaFormula||ref('sft'))
    amountExpressions.push(amountFormula)
    area+=item.sft
    sum+=item.amount
  })
  function aggregate(key,expressions){
    const col=positions[key]
    if(col) return 'SUM('+col+'27:'+col+(end-1)+')'
    const expression=expressions.join('+')
    return expression.length<=8192?expression:null
  }
  put(columnName(count-1)+end,area,aggregate('sft',areaExpressions))
  put(right+end,sum,aggregate('amount',amountExpressions))
  put(right+(end+1),transport)
  const gst=gstAmount(sum,tax)
  put(right+(end+2),gst,tax===null?'ROUND('+right+end+'*18%,2)':null)
  put(right+(end+3),sum+transport+gst,'SUM('+right+end+':'+right+(end+2)+')')
  zip.file(path,new XMLSerializer().serializeToString(xml))
  return zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
