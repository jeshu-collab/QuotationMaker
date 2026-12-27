// Stable keys keep formulas independent of editable labels and screen order.
const baseColumns=[
  ['serial','#','S.N',90],['floor','Floor','FLOOR',64],['spec','Specification','SPECIFICATIONS',132],
  ['code','Code','CODE',63],['width','Width (mm)','WIDTH',92],['height','Height (mm)','HEIGHT',95],
  ['qty','Qty','QTY',49],['pricing','Pricing','PRICING',88],['sft','Total SFT','SFT',82],
  ['price','Price (₹)','PRICE',78],['amount','Amount (₹)','TOTAL',101]
].map(([key,label,excel,width])=>({key,label,excel,width}))
let columns=[],nextColumn=0
function resetColumns(){
  columns=baseColumns.map(c=>({...c}))
  closeColumnMenu()
  renderColumns()
}
function exportColumns(){
  // Pricing is a form selector in the original template. Export it if renamed.
  return columns.filter(c=>!c.removed && (c.key!=='pricing'||c.name))
    .map(c=>({key:c.key,label:c.name||c.excel}))
}
function layoutLine(line){
  baseColumns.forEach((c,i)=>line.children[i].dataset.key=c.key)
  columns.forEach((c,i)=>{
    let cell=line.querySelector(':scope > [data-key="'+c.key+'"]')
    if(!cell){
      cell=document.createElement('label')
      cell.dataset.key=c.key
      cell.innerHTML='<span></span><input class="extra" maxlength="160">'
      cell.lastChild.dataset.key=c.key
      line.append(cell)
    }
    cell.hidden=Boolean(c.removed && c.key!=='serial')
    cell.style.order=i
    if(c.key==='serial'){
      cell.querySelector('b').hidden=!!c.removed
      cell.querySelector('b').dataset.heading=c.name||'Item'
    }
    if(cell.matches('label')){
      const name=c.name||c.label
      cell.firstChild.textContent=name
      const input=cell.lastChild
      input.setAttribute('aria-label',name)
      input.tabIndex=c.removed?-1:0
    }
    if(c.key==='amount') cell.dataset.heading=c.name||'Amount (₹)'
  })
}
function headingInput(c){
  const input=document.createElement('input')
  input.value=c.name||c.label
  input.maxLength=45
  input.setAttribute('aria-label','Rename '+c.label+' column')
  input.title='Edit column heading'
  input.onfocus=()=>input.select()
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}}
  input.oninput=()=>{
    uppercase(input)
    c.name=input.value.trim()
    for(const line of list.children) layoutLine(line)
    for(const other of document.querySelectorAll('input[data-heading="'+c.key+'"]')){
      if(other!==input) other.value=c.name||c.label
    }
  }
  input.dataset.heading=c.key
  input.onblur=()=>{input.value=c.name||c.label}
  return input
}
function toggleColumn(c){
  if(!c.removed && exportColumns().filter(x=>x.key!==c.key).length===0) return
  c.removed=!c.removed
  closeColumnMenu()
  renderColumns()
  refresh()
}
function insertColumn(at){
  const key='custom'+(++nextColumn)
  columns.splice(at,0,{key,label:'Column '+nextColumn,excel:'COLUMN '+nextColumn,width:125})
  closeColumnMenu()
  renderColumns()
  refresh()
  const scope=$('columnEditor').open?$('columnList'):document.querySelector('.head')
  const input=scope.querySelector('input[data-heading="'+key+'"]')
  input.focus()
  input.select()
}
function renderColumns(){
  const head=document.querySelector('.head')
  head.replaceChildren()
  $('columnList').replaceChildren()
  let rails=$('columnRails')
  if(!rails){
    rails=document.createElement('div')
    rails.id='columnRails'
    $('sheetGrid').appendChild(rails)
  }
  rails.replaceChildren()
  const tracks=[]
  columns.forEach((c,i)=>{
    const entry=document.createElement('div')
    const edit=headingInput(c)
    const insert=document.createElement('button')
    insert.type='button'
    insert.textContent='+'
    insert.title='Insert after '+(c.name||c.label)
    insert.setAttribute('aria-label',insert.title)
    insert.onclick=()=>insertColumn(i+1)
    const remove=document.createElement('button')
    remove.type='button'
    remove.textContent=c.removed?'Restore':'Delete'
    remove.className=c.removed?'restore':'delete'
    remove.disabled=!c.removed && !exportColumns().some(x=>x.key!==c.key)
    remove.onclick=()=>toggleColumn(c)
    entry.append(edit,insert,remove)
    $('columnList').append(entry)
    if(c.removed && c.key!=='serial') return
    const cell=document.createElement('div')
    cell.className='column'
    cell.dataset.key=c.key
    if(!c.removed) cell.append(headingInput(c))
    const seam=document.createElement('button')
    seam.type='button'
    seam.className='seam'
    seam.setAttribute('aria-label','Column options after '+(c.name||c.label))
    seam.onmouseenter=seam.onfocus=()=>showColumnMenu(c,i,seam)
    seam.onclick=()=>{
      showColumnMenu(c,i,seam)
      $('insertColumn').focus({preventScroll:true})
    }
    cell.append(seam)
    head.append(cell)
    const track=document.createElement('div')
    const rail=document.createElement('div')
    rail.className='rail'
    rail.onmouseenter=e=>showColumnMenu(c,i,rail,e.clientY)
    track.appendChild(rail)
    rails.appendChild(track)
    tracks.push(c.width)
  })
  $('sheetGrid').style.setProperty('--tracks',tracks.map(w=>w+'fr').join(' '))
  $('sheetGrid').style.setProperty('--grid-width',(tracks.reduce((a,b)=>a+b,0)+10*(tracks.length-1)+48)+'px')
  for(const line of list.children) layoutLine(line)
}
let menuTimer
function closeColumnMenu(){
  clearTimeout(menuTimer)
  $('columnMenu').hidden=true
}
function showColumnMenu(c,i,seam,y){
  clearTimeout(menuTimer)
  const menu=$('columnMenu')
  const box=seam.getBoundingClientRect()
  $('insertColumn').onclick=()=>insertColumn(i+1)
  $('deleteColumn').textContent='Delete '+(c.name||c.label)
  $('deleteColumn').hidden=!!c.removed || !exportColumns().some(x=>x.key!==c.key)
  $('deleteColumn').onclick=()=>toggleColumn(c)
  menu.hidden=false
  menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,box.left+box.width/2-menu.offsetWidth/2))+'px'
  const top=y??box.top
  menu.style.top=(top>menu.offsetHeight+8?top-menu.offsetHeight+4:(y??box.bottom)-4)+'px'
  const hide=()=>{
    clearTimeout(menuTimer)
    menuTimer=setTimeout(()=>{
      if(!menu.matches(':hover,:focus-within') && !seam.matches(':hover')) closeColumnMenu()
    },350)
  }
  seam.onmouseleave=menu.onmouseleave=hide
  menu.onmouseenter=()=>clearTimeout(menuTimer)
}
function discardDeletedCustomColumns(){
  const deleted=new Set(columns.filter(c=>c.removed && c.key.startsWith('custom')).map(c=>c.key))
  if(!deleted.size) return
  columns=columns.filter(c=>!deleted.has(c.key))
  for(const input of list.querySelectorAll('input.extra')){
    if(deleted.has(input.dataset.key)) input.closest('label').remove()
  }
  renderColumns()
}
function bindColumns(){
  $('columnEditor').addEventListener('close',discardDeletedCustomColumns)
  $('manage').onclick=()=>{$('columnEditor').showModal()}
  $('doneColumns').onclick=()=>$('columnEditor').close()
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.seam,#columnMenu')) closeColumnMenu()
  })
  document.addEventListener('keydown',e=>{if(e.key==='Escape') closeColumnMenu()})
  document.addEventListener('scroll',e=>{
    if(!$('columnMenu').contains(e.target)) closeColumnMenu()
  },true)
}
