module.exports = error => `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sign in · Quotation Maker</title>
<style>
*{box-sizing:border-box}body{font:16px system-ui,sans-serif;color:#14284a;background:#f4f7fc;display:grid;place-items:center;margin:0;min-height:100svh;padding:18px}
main{width:min(100%,400px);padding:clamp(22px,6vw,36px);background:white;border:1px solid #dbe3ef;border-radius:16px;box-shadow:0 12px 40px #102c550b}
header{display:flex;align-items:center;gap:10px;color:#2156d9;font-weight:700}h1{margin:28px 0 22px;font-size:28px;letter-spacing:-.8px}
label{display:block;font-size:14px;font-weight:600;margin:17px 0}
input,button{font:16px inherit;font-family:inherit;font-size:16px;width:100%;padding:13px 12px;border-radius:8px}
input{border:1px solid #c1cdde;margin-top:7px;color:inherit}
input:focus{outline:3px solid #dbe8ff;border-color:#2156d9}
button{border:0;background:#2156d9;color:white;font-weight:600;cursor:pointer;margin-top:6px}
button:hover{background:#1646b9}p{color:#a32a35;font-size:14px}
</style>
<main><header><svg width="30" height="34" viewBox="0 0 36 38" fill="currentColor"><path d="M1 8 17 1v36L1 30zm4 3v16l8 3V8zM20 1l15 7v22l-15 7zm4 7v9h7v-6zm0 13v9l7-3v-6z" fill-rule="evenodd"/></svg>Quotation Maker</header>
<h1>Sign in</h1>
<form action="/api/quote" method="post">
<label>Username<input name="username" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
<label>Password<input name="password" type="password" required autocomplete="current-password"></label>
${error?'<p role="alert">Incorrect username or password. Please try again.</p>':''}
<button>Sign in</button></form></main></html>`
