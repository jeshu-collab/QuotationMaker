// Produce a searchable A4 quotation locally from the same values as the workbook.
function quotationPDF(f,items,transport,tax,sections){
  const navy='#172e50', blue='#2455a0', tint='#eaf1fc'
  const join=(values,separator='   •   ')=>values.filter(Boolean).join(separator)
  const date=new Date((f.H16-25569)*86400000).toLocaleDateString('en-GB',
    {day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})
  const label=text=>({text,bold:true,fontSize:8,color:blue,margin:[0,0,0,3]})
  const info=(key,value)=>({stack:[label(key),{text:value||'—',lineHeight:1.2}]})
  const heading=text=>({text,bold:true,color:navy,fontSize:11,margin:[0,10,0,5]})
  const tableLayout={
    hLineWidth:()=>0.5,vLineWidth:()=>0,hLineColor:()=>'#cfdaeb',
    paddingTop:()=>5,paddingBottom:()=>5,paddingLeft:()=>3,paddingRight:()=>3
  }
  const line=(values,header=false)=>values.map((value,index)=>({
    text:String(value),alignment:index>=4?'right':'left',
    bold:header||index===9,color:header?'white':navy,
    fillColor:header?navy:undefined
  }))
  const rows=[line(['#','Floor','Specification','Code','W (mm)','H (mm)','Qty','SFT','Rate (₹)','Amount (₹)'],true)]
  let sum=0,area=0
  items.forEach((i,index)=>{
    sum+=i.amount
    area+=i.sft
    rows.push(line([index+1,i.floor,i.spec+(i.flat?' (FLAT)':''),i.code,i.width||'—',
      i.height||'—',i.qty,format(i.sft),format(i.price),format(i.amount)]))
  })
  const gst=gstAmount(sum,tax)
  const totalRows=[['Subtotal',sum],['Transport',transport],['GST 18%',gst],['Grand total',sum+transport+gst]]
    .map(([name,value],i)=>[name,money(value)].map((text,j)=>({
      text,bold:i===3,alignment:j?'right':'left',fillColor:i===3?tint:undefined
    })))
  const content=[
    {columns:[{width:'*',stack:[
      {text:f.B3,fontSize:19,bold:true,color:navy,margin:[0,0,0,4]},
      {text:join([f.B6,f.B7,f.B8],'\n'),lineHeight:1.15},
      {text:join([f.B13,f.B14]),bold:true,margin:[0,4,0,2]}, {text:f.B10}
    ]},{width:150,alignment:'right',stack:[
      {text:'QUOTATION',fontSize:15,bold:true,color:blue}, {text:date,margin:[0,5,0,0]}
    ]}]},
    {canvas:[{type:'line',x1:0,x2:531,y1:0,y2:0,lineWidth:1.5,lineColor:blue}],margin:[0,10,0,10]},
    {columns:[info('CUSTOMER',join([f.C16,f.C17],'\n')),info('SITE LOCATION',f.C18),
      info('SALES EXECUTIVE',join([f.H17,f.H18],'\n'))],columnGap:14},
    {columns:[info('SUBJECT',join([f.C19,f.C20,f.C21,f.C22],'\n')),
      info('PROFILE',join([f.H19,f.H20,f.H21,f.H22],'\n'))],columnGap:14,margin:[0,10,0,0]},
    heading(f.E25||'LINE ITEMS'),
    {fontSize:8,table:{headerRows:1,keepWithHeaderRows:1,dontBreakRows:true,
      widths:[15,30,'*',27,34,34,20,38,49,64],body:rows},layout:tableLayout},
    {unbreakable:true,margin:[0,8,0,0],columns:[
      {width:'*',text:'Total area   '+format(area)+' SFT',bold:true,margin:[0,6,0,0]},
      {width:212,table:{widths:[82,118],body:totalRows},layout:tableLayout}
    ]}
  ]
  sections.forEach((lines,index)=>{
    const entries=lines.map((text,i)=>({
      columns:[{width:20,text:(i+1)+'.',bold:true,color:blue},{width:'*',text}],
      fontSize:8.5,lineHeight:1.2,margin:[0,0,0,5]
    }))
    if(!entries.length) return
    const title=heading(index?'TERMS AND CONDITIONS':'SPECIFICATIONS')
    if(lines.reduce((n,text)=>n+Math.ceil(text.length/80),0)<32){
      content.push({unbreakable:true,stack:[title,...entries]})
    }else{
      content.push({unbreakable:true,stack:[title,entries.shift()]},...entries)
    }
  })
  content.push({text:'THANKING YOU AND WE ASSURE YOU OF OUR BEST PRODUCT, BEST PRICE AND BEST SERVICE AT ALL TIME',
    fontSize:8,alignment:'center',bold:true,color:blue,margin:[0,12,0,0]})
  const doc={pageSize:'A4',pageMargins:[32,32,32,40],defaultStyle:{fontSize:9,color:navy},
    info:{title:'Quotation - '+f.C16,author:f.B3},content,
    footer:(page,count)=>({text:page+' / '+count,alignment:'right',fontSize:8,margin:[32,10]})}
  return new Promise(resolve=>pdfMake.createPdf(doc).getBlob(resolve))
}
