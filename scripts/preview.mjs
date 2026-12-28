// Local-only static preview. Only tracked site files are eligible to be served.
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,sep,extname} from 'node:path';

const root=await realpath(fileURLToPath(new URL('../',import.meta.url)));
const files=new Set(execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0'));
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.wasm':'application/wasm','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml',
  '.jpg':'image/jpeg','.json':'application/json','.pdf':'application/pdf','.woff2':'font/woff2',
  '.txt':'text/plain; charset=utf-8','.ico':'image/x-icon','.nnue':'application/octet-stream','.gz':'application/gzip'};
const server=createServer(async(req,res)=>{
  try {
    let name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1);
    if (name===''||name.endsWith('/')) name+='index.html';
    const type=types[extname(name)];
    if (!type || !files.has(name) || /^(tests|scripts|\.)/.test(name)) throw Error();
    const path=await realpath(resolve(root,name));
    if (!path.startsWith(root+sep)) throw Error();
    const data=await readFile(path);
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
});
server.listen(Number(process.argv[2]||8000),'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port;
  console.log('學生站  '+url+'/arena/\n課堂覆盤  '+url+'/#8A\n教師站  '+url+'/teacher/');
});
