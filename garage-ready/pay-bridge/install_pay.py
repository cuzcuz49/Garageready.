"""Prepare an isolated 918 Pay instance with Garage Ready Square routes.
© Matthew Blake Ward / 918 Technologies.
"""
import argparse, hashlib, pathlib, zipfile, shutil, sys
HERE=pathlib.Path(__file__).resolve().parent
PIN="3b30e4fad9ae75cebc1b0d5d37ee74df3dfa7be2add6e556a5f2eb1398c65977"
def replace_once(s,a,b):
    if s.count(a)!=1:raise ValueError("Unexpected 918 Pay source version")
    return s.replace(a,b,1)
def install(archive,dest):
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=PIN:raise ValueError("Unrecognized 918 Pay archive")
    if dest.exists():raise ValueError("Use a new isolated directory")
    dest.mkdir(parents=True)
    with zipfile.ZipFile(archive) as z:
        for name in ('server.mjs','package.json','README.md','tests/payment.test.mjs','public/index.html','public/app.js','public/style.css'):
            p=dest/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read('918-pay/'+name))
    server=dest/'server.mjs';s=server.read_text()
    s=replace_once(s,"import { createServer } from 'node:http';","import { createServer } from 'node:http';\nimport { garageRoutes } from './garage/routes.mjs';")
    s=replace_once(s,'const routes=createServer(async(req,res)=>{try{','const garage=garageRoutes(db);\nconst routes=createServer(async(req,res)=>{try{')
    s=replace_once(s,"const p=url.pathname,m=req.method||'GET';","const p=url.pathname,m=req.method||'GET';\n if(await garage.handle(req,res,url))return;")
    s=replace_once(s,"if(!p.startsWith('/api/'))throw error(404,'Not found');admin(req);","if(!p.startsWith('/api/'))throw error(404,'Not found');admin(req);\n if(p==='/api/garage-square'&&m==='GET')return json(res,200,garage.summary());")
    server.write_text(s)
    bridge=dest/'garage';bridge.mkdir()
    for name in ('square.mjs','routes.mjs','store.html','store.js','store.css','bridge.test.mjs'):
        shutil.copy2(HERE/name,bridge/name)
    sys.path.insert(0,str(HERE.parent/'autoearn'));from install_profile import workbook
    product=dest/'products'/'GarageReady_Buyer_Workbook_v1.zip';product.parent.mkdir();workbook(product)
    digest=hashlib.sha256(product.read_bytes()).hexdigest()
    env=(HERE/'garage.env.example').read_text().replace('GARAGE_PRODUCT_PATH=','GARAGE_PRODUCT_PATH='+str(product.resolve())).replace('GARAGE_PRODUCT_SHA256=','GARAGE_PRODUCT_SHA256='+digest)
    (dest/'garage.env.example').write_text(env)
    print('Installed isolated 918 Pay Garage Ready bridge; mode disabled by default.')
    print('Product SHA256:',digest)
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('archive',type=pathlib.Path);a.add_argument('destination',type=pathlib.Path);q=a.parse_args();install(q.archive,q.destination)
