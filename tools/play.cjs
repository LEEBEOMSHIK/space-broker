// Serve only runtime files on the local machine. Keep a stable origin for saves.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp',
  '.glb':'model/gltf-binary','.ogg':'audio/ogg','.mp4':'video/mp4'};
const port=Number(process.argv[2]||4178);
http.createServer((req,res)=>{
  const url=req.url.split('?')[0],file=url==='/'?'index.html':url.slice(1);
  const type=types[path.extname(file)];
  if(!type||!/^(?:assets\/(?:[a-zA-Z0-9_-]+\/)*)?[a-zA-Z0-9_.-]+$/.test(file)){
    res.writeHead(404).end();return;
  }
  fs.readFile(path.join(root,file),(error,data)=>{
    if(error){res.writeHead(404).end();return}
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'});
    res.end(data);
  });
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
