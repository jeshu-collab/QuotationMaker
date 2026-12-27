// Load fictional data for the login-free trial only, after app.js initializes.
for(const [id,value] of Object.entries({
  B3:'DEMO WINDOWS',address:'123 SAMPLE ROAD, DEMO CITY',B13:'00000 00001',B14:'00000 00002',
  H17:'DEMO SALES',H18:'00000 00001',C16:'DEMO CUSTOMER',C17:'00000 00000',
  C18:'SAMPLE HOUSE, HYDERABAD',E25:'DEMO QUOTATION',transport:'1300'
})) $(id).value=value

const sampleRows=[
  ['GF','KITCHEN','SW',900,1200,1,300],
  ['GF','HALL','SW',1800,1200,1,300],
  ['1F','BEDROOM','SW',1500,1200,2,300],
  ['1F','STAIRCASE','FX',900,1500,1,280],
  ['1F','VENTILATOR','VT',600,600,2,1400]
]
sampleRows.forEach((values,i)=>{
  const line=i ? addItem() : list.firstElementChild
  line.querySelectorAll('input:not(.calculated)').forEach((input,j)=>input.value=values[j])
  line.querySelector('select').value=values[2]==='VT'?'Flat':'Per SFT'
})
refresh()
