// Convert this template's first worksheet locally. Read cached Excel formula
// results, so the PDF never has a separate pricing or tax calculation.
async function quotationPDF(xlsx,preview=false){
  const zip=await JSZip.loadAsync(xlsx)
  async function read(path){
    const source=await zip.file('xl/'+path+'.xml').async('string')
    return new DOMParser().parseFromString(source,'application/xml')
  }
  const [sheet,styles,theme]=await Promise.all([
    read('worksheets/sheet1'),read('styles'),read('theme/theme1')
  ])
  const attr=(el,key)=>el?.getAttribute(key)
  const child=(el,key)=>el?.getElementsByTagName(key)[0]
  const scheme=theme.getElementsByTagNameNS('*','clrScheme')[0]
  const palette=['lt1','dk1','lt2','dk2'].map(name=>{
    const color=scheme.getElementsByTagNameNS('*',name)[0].firstElementChild
    return attr(color,'lastClr')||attr(color,'val')
  })
  function color(el){
    const rgb=attr(el,'rgb')||palette[attr(el,'theme')]
    if(!rgb) return '#000000'
    const tint=Number(attr(el,'tint'))
    return '#'+rgb.slice(-6).replace(/../g,hex=>{
      const n=parseInt(hex,16)
      const adjusted=tint<0?n*(1+tint):n+(255-n)*tint
      return Math.round(adjusted).toString(16).padStart(2,'0')
    })
  }
  const fonts=child(styles,'fonts').children
  const fills=child(styles,'fills').children
  const borders=child(styles,'borders').children
  const rows=Array.from(sheet.getElementsByTagName('row'))
  const rowHeight=row=>Number(attr(row,'ht')||15)*0.405
  // Fit moderate quotes on A4. Let longer worksheets paginate at readable size.
  const naturalHeight=rows.reduce((total,row)=>total+rowHeight(row)+0.5,0)
  const scale=Math.min(1,Math.max(0.86,772/naturalHeight))
  const formats=Array.from(child(styles,'cellXfs').children,xf=>{
    const font=fonts[attr(xf,'fontId')]
    const fill=child(fills[attr(xf,'fillId')],'patternFill')
    const border=borders[attr(xf,'borderId')]
    const edges=['left','top','right','bottom'].map(side=>child(border,side))
    return {
      numberFormat:Number(attr(xf,'numFmtId')),
      style:{
        fontSize:Math.max(6.2,Number(attr(child(font,'sz'),'val'))*0.39)*scale,
        bold:Boolean(child(font,'b')),color:color(child(font,'color')),
        decoration:child(font,'u')?'underline':undefined,
        alignment:attr(child(xf,'alignment'),'horizontal')||'left',
        fillColor:attr(fill,'patternType')==='solid'?color(child(fill,'fgColor')):undefined,
        border:edges.map(e=>Boolean(attr(e,'style'))),
        borderColor:edges.map(e=>color(child(e,'color')))
      }
    }
  })
  function display(cell,fmt){
    if(attr(cell,'t')==='inlineStr') return child(cell,'is')?.textContent||''
    const value=child(cell,'v')?.textContent
    if(!value) return ''
    if(fmt===2) return Number(value).toFixed(2)
    if(fmt===14) return new Date((Number(value)-25569)*86400000).toLocaleDateString('en-IN',{timeZone:'UTC'})
    return value
  }

  // Use all configured columns from B to the final amount. The surrounding
  // empty columns are represented by page margins.
  const columns=Array.from(sheet.getElementsByTagName('col'))
    .filter(c=>attr(c,'min')>=2)
    .map(c=>Number(attr(c,'width')))
  const sum=columns.reduce((a,b)=>a+b,0)
  const widths=columns.map(w=>w/sum*534-3.6)
  const number=ref=>ref.match(/^[A-Z]+/)[0].split('').reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)
  const spans=new Map()
  for(const merge of sheet.getElementsByTagName('mergeCell')){
    const [a,b]=attr(merge,'ref').split(':')
    spans.set(a,number(b)-number(a)+1)
  }
  const body=[]
  const heights=[]
  for(const row of rows){
    const n=attr(row,'r')
    const cells=new Map(Array.from(row.children,c=>[attr(c,'r'),c]))
    const line=[]
    const height=rowHeight(row)*scale
    while(line.length<widths.length){
      const key=columnName(2+line.length)+n
      const cell=cells.get(key)
      const fmt=formats[Number(attr(cell,'s')||0)]
      const text=display(cell,fmt.numberFormat)
      const colSpan=spans.get(key)||1
      const style={...fmt.style,border:[...fmt.style.border]}
      // A merged range may store its right border on the final cell.
      if(colSpan>1){
        const end=cells.get(columnName(2+line.length+colSpan-1)+n)
        const right=formats[Number(attr(end,'s')||0)].style
        if(right.border[2]) style.border[2]=true
      }
      if(key==='B18') style.fontSize=5.3
      const top=Math.max(0,(height-style.fontSize*1.18)/2)
      line.push({...style,text,colSpan,margin:[0,top,0,0]})
      for(let i=1;i<colSpan;i++) line.push({})
    }
    body.push(line)
    heights.push(height)
  }
  if(preview) renderWorksheet(body,columns,heights)
  const doc={
    pageSize:'A4',pageMargins:[30,28,30,28],
    content:[{
      table:{body,widths,heights,dontBreakRows:true},
      layout:{
        paddingLeft:()=>1.5,paddingRight:()=>1.5,paddingTop:()=>0,paddingBottom:()=>0,
        hLineWidth:()=>0.5,vLineWidth:()=>0.5
      }
    }]
  }
  return new Promise(resolve=>pdfMake.createPdf(doc).getBlob(resolve))
}

// Mobile browsers often cannot display PDF blobs inside iframes. Use the
// same worksheet model to show a continuous, zoomable preview on touch screens.
function renderWorksheet(body,columns,heights){
  const host=document.getElementById('sheetPreview')
  const table=document.createElement('table')
  const group=document.createElement('colgroup')
  table.appendChild(group)
  const total=columns.reduce((a,b)=>a+b,0)
  columns.forEach(width=>{
    const col=document.createElement('col')
    col.style.width=100*width/total+'%'
    group.appendChild(col)
  })
  body.forEach((row,index)=>{
    const tr=table.insertRow()
    tr.style.height=heights[index]/5.34+'cqw'
    for(const cell of row){
      if(!cell.colSpan) continue
      const td=tr.insertCell()
      td.colSpan=cell.colSpan
      td.textContent=cell.text
      Object.assign(td.style,{
        fontSize:cell.fontSize/5.34+'cqw',fontWeight:cell.bold?'700':'400',
        textAlign:cell.alignment,color:cell.color,backgroundColor:cell.fillColor||'',
        textDecoration:cell.decoration||'none'
      })
      ;['Left','Top','Right','Bottom'].forEach((edge,i)=>{
        if(cell.border[i]) td.style['border'+edge]='1px solid '+cell.borderColor[i]
      })
    }
  })
  const page=document.createElement('div')
  page.appendChild(table)
  host.replaceChildren(page)
  let zoom=1
  function resize(next){
    zoom=Math.min(4,Math.max(1,next))
    page.style.width=zoom*100+'%'
    document.getElementById('zoomOut').disabled=zoom===1
    document.getElementById('zoomIn').disabled=zoom===4
  }
  document.getElementById('zoomOut').onclick=()=>resize(zoom-0.5)
  document.getElementById('zoomIn').onclick=()=>resize(zoom+0.5)
  document.getElementById('zoomFit').onclick=()=>resize(1)
  resize(1)
}
