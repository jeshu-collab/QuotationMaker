const $ = id=>document.getElementById(id)
const paths={
  eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2q0-4 8-4t8 4v2',
  box:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  down:'m6 9 6 6 6-6',plus:'M5 12h14M12 5v14',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  ruler:'M2 15 15 2l7 7L9 22zM6 11l3 3m1-7 3 3m1-7 3 3',
  trash:'M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7'
}
function icon(key,size=18){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
}
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.icon,i.closest('h2')?22:18))
const format = n=>n.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})
const money = n=>'₹'+format(n)
const list = $('rows')
const labels = baseColumns.map(c=>c.label)
function setFolded(line,folded){
  line.classList.toggle('folded',folded)
  line.querySelector('.item-toggle').setAttribute('aria-expanded',String(!folded))
}
function updateFoldButton(){
  const expanded=list.querySelector('.row:not(.folded)')
  $('foldItems').textContent=expanded?'Collapse all':'Expand all'
  $('foldItems').hidden=list.children.length<2
}
$('foldItems').onclick=()=>{
  const fold=Boolean(list.querySelector('.row:not(.folded)'))
  for(const line of list.children) setFolded(line,fold)
  updateFoldButton()
}
function showCompany(open){
  $('companyToggle').setAttribute('aria-expanded',String(open))
  document.querySelector('header').classList.toggle('expanded',open)
}
$('companyToggle').onclick=()=>showCompany($('companyToggle').getAttribute('aria-expanded')!=='true')
// Reveal collapsed invalid inputs before native form validation tries to focus them.
document.addEventListener('invalid',event=>{
  const line=event.target.closest('#rows .row')
  if(line){setFolded(line,false);updateFoldButton()}
  if(event.target.closest('header')) showCompany(true)
  const details=event.target.closest('details')
  if(details) details.open=true
},true)
function addItem(before=null,batch=false){
  const line=document.createElement('div')
  line.className='row'
  const field=(index,attrs)=>`<label><span>${labels[index]}</span><input aria-label="${labels[index]}" ${attrs}></label>`
  line.innerHTML=`<span class="controls">
    <button type="button" class="insert">${icon('plus')}</button>
    <button type="button" class="delete">${icon('trash',16)}</button>
    <b></b><button class="item-toggle" type="button" aria-expanded="true"><span class="item-name"></span><span class="item-cost"></span>${icon('down')}</button></span>`+field(1,'')+field(2,'required')+
    field(3,'')+[4,5].map(i=>field(i,'type="number" step="any" min="0.01"  required')).join('')+
    field(6,'type="number" min="1"')+
    '<label><span>Pricing</span><select aria-label="Pricing"><option value=""></option><option>Per SFT</option><option>Flat</option></select></label>'+
    field(8,'class="calculated" type="number" min="0" step="any" ')+
    field(9,'type="number" step=".01" min="0" required ')+
    '<strong></strong><div class="divider"><div class="menu">'+
    '<button type="button" class="insert">'+icon('plus',16)+'Insert here</button>'+
    '<button type="button" class="delete">'+icon('trash',15)+'<span></span></button></div></div>'
  line.querySelector('.item-toggle').onclick=()=>{
    setFolded(line,!line.classList.contains('folded'))
    updateFoldButton()
  }
  const insert=()=>{
    const added=addItem(line)
    added.querySelector('label:not([hidden]) input')?.focus()
  }
  const remove=()=>{
    line.remove()
    if(!list.children.length) addItem()
    refresh()
  }
  line.querySelectorAll('.insert').forEach(button=>button.onclick=insert)
  line.querySelectorAll('.delete').forEach(button=>button.onclick=remove)
  if(!before && list.children.length) setFolded(line,true)
  list.insertBefore(line,before)
  layoutLine(line)
  if(!batch) refresh()
  return line
}
function gstAmount(sum,tax){
  return tax??Math.round((sum*0.18+Number.EPSILON)*100)/100
}
function refresh(){
  let sum=0, area=0
  const items=[...list.children].map((line,index)=>{
    const [floor,spec,code,width,height,qty,pricing,override,price]=line.querySelectorAll('input:not(.extra),select')
    const flat=pricing.value==='Flat'
    const manual=override.value!==''
    const visible=el=>!el.parentElement.hidden
    for(const input of [floor,spec,code,width,height,qty,pricing,override,price]) input.disabled=!visible(input)
    // Validate only populated rows, including manual zero prices and custom text.
    const extras=[...line.querySelectorAll('.extra')].filter(visible)
    const used=[floor,spec,code,width,height,qty,override,price,...extras].some(el=>
      visible(el) && (el.value.trim()!=='' || el.validity.badInput)
    ) || (visible(pricing) && pricing.value!=='')
    line.classList.toggle('unused',!used)
    qty.required=used && visible(qty)
    spec.required=used && visible(spec)
    width.required=used && !flat && !manual && visible(width)
    height.required=used && !flat && !manual && visible(height)
    price.required=used && visible(price)
    override.required=used && !flat && visible(override) && ((!visible(width) && !width.value) || (!visible(height) && !height.value))
    const mm2=height.value*width.value
    const unit=mm2/90000
    const calculated=flat?0:unit*qty.value
    override.placeholder=used?calculated.toFixed(2):''
    const sft=manual?Number(override.value):calculated
    const amount=(flat?qty.value:sft)*price.value
    const n=index+1
    line.querySelector('.controls b').textContent=n
    line.querySelector('.divider span').textContent='Delete row '+n
    for(const [action,label] of [['insert','Insert before row '],['delete','Delete row ']]){
      const button=line.querySelector('.controls .'+action)
      button.title=label+n
      button.setAttribute('aria-label',button.title)
    }
    line.children[10].textContent=used?format(amount):''
    const name=visible(spec)&&spec.value.trim()||'Item'
    line.querySelector('.item-name').textContent=n+'. '+name
    line.querySelector('.item-cost').textContent=line.children[10].hidden?'':money(amount)
    if(!used) return null
    area+=sft
    sum+=amount
    const custom=Object.fromEntries(extras.map(el=>[el.dataset.key,el.value.trim()]))
    return {custom,floor:floor.value.trim(),spec:spec.value.trim(),code:code.value.trim(),width:+width.value,height:+height.value,qty:+qty.value,flat,manual,price:+price.value,sft,amount}
  }).filter(Boolean)
  updateFoldButton()
  $('count').textContent=items.length+' / '+list.children.length
  $('area').textContent=format(area)+' SFT'
  $('subtotal').textContent=money(sum)
  const gst=$('gst')
  gst.placeholder=gstAmount(sum,null).toFixed(2)
  $('total').textContent=money(sum+Number($('transport').value)+Number(gst.value||gst.placeholder))
  $('status').textContent=''
  return items
}
function uppercase(el){
  if(!['text','tel','textarea'].includes(el.type)) return
  const value=el.value
  const upper=value.toUpperCase()
  if(value===upper) return
  // Preserve the caret even when capitalization expands a character.
  const offset=i=>value.slice(0,i).toUpperCase().length
  const start=offset(el.selectionStart), end=offset(el.selectionEnd)
  const direction=el.selectionDirection
  el.value=upper
  el.setSelectionRange(start,end,direction)
}
function init(){
  $('quote').reset()
  showCompany(false)
  list.replaceChildren()
  resetColumns()
  const now=new Date()
  $('H16').value=new Date(+now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  if(typeof template==='undefined'){
    $('status').textContent='Missing private template. Run prepare.py with the original workbook.'
    $('preview').disabled=$('process').disabled=$('pdf').disabled=true
    return
  }
  const d=template.defaults
  for(const key of ['B3','address','B13','B14','gstin','H17','H18']) $(key).value=d[key]
  $('H18').dataset.linked=String(d.H18===d.B13)
  for(const [id,col] of [['subject','C'],['profile','H']]){
    $(id).value=[19,20,21,22].map(n=>d[col+n]).join('\n').trimEnd()
  }
  Array.from($('quote').elements).forEach(uppercase)
  for(let i=0;i<20;i++) addItem(null,true)
  refresh()
}
$('reset').onclick=()=>{if(confirm('Clear this quotation and start again?')) init()}
// The company field belongs to the form but sits outside it in the header.
function handleEntry(e){
  const el=e.target
  if(el.form!==$('quote') || e.isComposing) return
  uppercase(el)
  // The original sales contact is the primary phone until edited independently.
  if(el.id==='H18') el.dataset.linked='false'
  if(el.id==='B13' && $('H18').dataset.linked==='true') $('H18').value=el.value
  const item=el.closest('#rows .row')
  if(item){
    const pricing=item.querySelector('select')
    const qty=item.querySelector('[data-key="qty"] input')
    if(el===qty || el===pricing) el.dataset.manual=el.value?'yes':''
    const entered=[...item.querySelectorAll('input,select')].some(field=>
      (field!==qty && field!==pricing || field.dataset.manual) && field.value.trim())
    if(!pricing.dataset.manual) pricing.value=entered?(pricing.value||'Per SFT'):''
    if(!qty.dataset.manual && el!==qty) qty.value=entered?'1':''
  }
  if(el.parentElement.dataset.key==='code'){
    const row=el.closest('.row')
    const code=el.value.trim().toUpperCase()
    if(['SW','FX','VT'].includes(code)) row.querySelector('select').value=code==='VT'?'Flat':'Per SFT'
  }
  refresh()
}
document.addEventListener('input',handleEntry)
document.addEventListener('compositionend',handleEntry)
const viewer=$('viewer')
const frame=viewer.querySelector('iframe')
$('closePreview').onclick=()=>viewer.close()
viewer.onclose=()=>{
  URL.revokeObjectURL(frame.src)
  frame.removeAttribute('src')
  $('sheetPreview').replaceChildren()
  $('openPdf').removeAttribute('href')
}
$('quote').onsubmit=async event=>{
  event.preventDefault()
  const items=refresh()
  if(!items.length){
    const first=list.firstElementChild
    setFolded(first,false)
    updateFoldButton()
    first.querySelector('label:not([hidden]) input')?.focus()
    $('status').textContent='Enter at least one line item before exporting.'
    $('status').scrollIntoView?.({block:'nearest'})
    return
  }
  if(!$('quote').reportValidity()) return
  const fields={H16:Date.parse($('H16').value)/86400000+25569}
  for(const id of ['B1','B3','B13','B14','C16','C17','C18','E25','H17','H18']) fields[id]=$(id).value.trim()
  const address=$('address').value.trim()
  if(!address){ showCompany(true); $('address').focus(); return }
  const parts=address.split(/\n+/)
  // Split single-line addresses at word boundaries for the original three header rows.
  if(parts.length===1 && address.length>48){
    parts.length=0
    let rest=address
    while(rest.length>48 && parts.length<2){
      const cut=rest.lastIndexOf(' ',48)
      if(cut<=0) break
      parts.push(rest.slice(0,cut))
      rest=rest.slice(cut+1)
    }
    parts.push(rest)
  }
  fields.B6=parts[0]
  fields.B7=parts[1]||''
  fields.B8=parts.slice(2).join(' ')
  fields.B10=$('gstin').value.trim()?'GSTIN: '+$('gstin').value.trim():''
  const tax=$('gst').value===''?null:Number($('gst').value)
  if(!fields.C16 || columns.some(c=>c.key==='spec' && !c.removed) && items.some(item=>!item.spec)){
    const invalid=[...list.querySelectorAll('.row:not(.unused)')].find((line,i)=>!items[i].spec)
    if(invalid){setFolded(invalid,false);updateFoldButton()}
    $('status').textContent='Enter a customer name and a specification for each item.'
    if(!fields.C16) $('C16').focus()
    else invalid?.querySelector('[data-key="spec"] input')?.focus()
    return
  }
  for(const [id,col] of [['subject','C'],['profile','H']]){
    const lines=$(id).value.split('\n')
    if(lines.length>4){
      document.querySelector('details').open=true
      $(id).focus()
      alert('Use up to four lines for the '+id+'.')
      return
    }
    for(let i=0;i<4;i++) fields[col+(19+i)]=lines[i]||''
  }
  const sections=['specifications','terms'].map(id=>$(id).value.split('\n')
    .map(line=>line.trim()).filter(Boolean).map(line=>line
      .replaceAll('[COMPANY]',()=>fields.B3).replaceAll('[PROFILE]',()=>fields.H19)))
  const preview=event.submitter===$('preview')
  const pdf=preview || event.submitter===$('pdf')
  $('preview').disabled=$('process').disabled=$('pdf').disabled=true
  try{
    const xlsx=await workbook(fields,items,Number($('transport').value),tax,sections,exportColumns())
    const blob=pdf?await quotationPDF(xlsx,preview):xlsx
    if(preview){
      frame.src=$('openPdf').href=URL.createObjectURL(blob)
      viewer.showModal()
      $('sheetPreview').scrollTo?.(0,0)
      return
    }
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download='Quotation - '+fields.C16.replace(/[\\/:*?"<>|]/g,'-')+' - '+$('H16').value+(pdf?'.pdf':'.xlsx')
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    $('status').textContent=(pdf?'PDF':'Excel')+' quotation ready. Check your downloads.'
  } catch(error){$('status').textContent='Could not create quotation. '+error.message}
  finally{$('preview').disabled=$('process').disabled=$('pdf').disabled=false}
}
bindColumns()
init()
