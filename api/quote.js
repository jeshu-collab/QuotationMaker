const {createHmac,timingSafeEqual,scrypt}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const login=require('./_login')
const cookie='__Host-quote'
const duration=8*60*60
const attempts=new Map()
const equal=(a,b)=>a.length===b.length && timingSafeEqual(a,b)
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store, max-age=0')
  res.setHeader('Content-Type','text/html; charset=utf-8')
  const config=process.env.QUOTE_AUTH
  if(!config){res.statusCode=503;return res.end('Sign-in is not configured.')}
  const {username,salt,hash,secret}=JSON.parse(config)
  const sign=value=>createHmac('sha256',secret).update(value).digest()
  const now=Math.floor(Date.now()/1000)
  if(req.method==='POST'){
    if(req.headers['sec-fetch-site']==='cross-site'){res.statusCode=403;return res.end()}
    const body=typeof req.body==='string'?Object.fromEntries(new URLSearchParams(req.body)):req.body||{}
    const logout=body.action==='logout'
    if(!logout){
      const ip=req.headers['x-real-ip']||req.socket.remoteAddress
      for(const [key,item] of attempts) if(item.until<=now) attempts.delete(key)
      const failures=attempts.get(ip)||{count:0,until:now+120}
      if(failures.count>=8){res.statusCode=429;return res.end('Too many attempts. Please wait two minutes.')}
      failures.count++
      attempts.set(ip,failures)
      const password=typeof body.password==='string'?body.password.slice(0,512):''
      const key=await derive(password,salt,64)
      if(!equal(key,Buffer.from(hash,'hex')) || body.username!==username){
        res.statusCode=401
        return res.end(login(true))
      }
      attempts.delete(ip)
    }
    const expiry=String(now+duration)
    const value=logout?'':expiry+'.'+sign(expiry).toString('hex')
    res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+(logout?0:duration))
    res.writeHead(303,{Location:'/'})
    return res.end()
  }
  if(req.method!=='GET' && req.method!=='HEAD'){res.statusCode=405;return res.end()}
  const token=(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||''
  const [expiry,signature]=token.split('.')
  if(!/^\d+$/.test(expiry)||Number(expiry)<=now||!signature||!equal(sign(expiry),Buffer.from(signature,'hex'))){
    return res.end(login(false))
  }
  res.end(require('./_quotation')())
}
