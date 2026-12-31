const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {WebSocketServer}=require('ws');
const pagina=[path.join(__dirname,'index.html'),path.join(__dirname,'public','index.html')].find(f=>fs.existsSync(f)),salas=new Map();
const web=http.createServer((req,res)=>{
 if(req.url.split('?')[0]!=='/'){res.writeHead(404);return res.end();}
 res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});fs.createReadStream(pagina).pipe(res);});
const wss=new WebSocketServer({server:web,maxPayload:2048});
const enviar=(ws,m)=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function codigo(){let c;do c=Array.from({length:6},()=>ABC[crypto.randomInt(ABC.length)]).join('');while(salas.has(c));return c;}
function sair(ws){const s=salas.get(ws.sala);ws.sala=null;if(!s)return;
 const i=s.j.indexOf(ws);if(i>=0)s.j[i]=null;
 if(!s.j.some(Boolean))salas.delete(s.codigo);else s.j.forEach(o=>enviar(o,{t:'saiu'}));}
function entrar(ws,s){const i=s.j.indexOf(null);if(i<0)return enviar(ws,{t:'erro',m:'A sala está cheia'});
 s.j[i]=ws;ws.sala=s.codigo;enviar(ws,{t:'sala',codigo:s.codigo,vaga:i,semente:s.semente});
 if(s.j.every(Boolean))s.j.forEach(o=>enviar(o,{t:'amigo'}));}
wss.on('connection',ws=>{ws.vivo=true;ws.n=0;ws.on('pong',()=>ws.vivo=true);ws.on('error',()=>{});
 ws.on('message',dados=>{if(++ws.n>60)return;let m;try{m=JSON.parse(dados);}catch{return;}if(!m)return;
  if(m.t==='criar'){sair(ws);const s={codigo:codigo(),semente:Number.isInteger(m.semente)?m.semente:1,j:[null,null]};salas.set(s.codigo,s);entrar(ws,s);}
  else if(m.t==='entrar'){const s=salas.get(String(m.codigo||'').trim().toUpperCase());if(!s)return enviar(ws,{t:'erro',m:'Sala não encontrada'});if(s.codigo!==ws.sala){sair(ws);entrar(ws,s);}}
  else if(m.t==='estado'){const s=salas.get(ws.sala),e=m.e;
   if(!s||!Array.isArray(e)||e.length>64||!e.every(Number.isFinite))return;
   s.j.forEach(o=>o!==ws&&enviar(o,{t:'estado',e}));}
  else if(m.t==='sair')sair(ws);});
 ws.on('close',()=>sair(ws));});
setInterval(()=>wss.clients.forEach(w=>w.n=0),1000);
setInterval(()=>wss.clients.forEach(w=>{if(!w.vivo)return w.terminate();w.vivo=false;w.ping();}),15000);
web.listen(process.env.PORT||2567,()=>console.log('Volta Livre na porta',web.address().port));
