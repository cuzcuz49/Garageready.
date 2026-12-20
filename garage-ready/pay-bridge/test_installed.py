"""Build the actual original 918 Pay package and confirm disabled-mode boundaries."""
import json, os, pathlib, subprocess, sys, tempfile, time, urllib.error, urllib.request, zipfile, socket
from install_pay import install
def get(url,method="GET",data=None,headers=None):
    req=urllib.request.Request(url,method=method,data=data,headers=headers or {})
    try:
        with urllib.request.urlopen(req,timeout=4) as r:return r.status,r.read()
    except urllib.error.HTTPError as e:return e.code,e.read()
if __name__=="__main__":
    archive=pathlib.Path(sys.argv[1])
    with tempfile.TemporaryDirectory() as t:
        root=pathlib.Path(t)/"pay";install(archive,root)
        with zipfile.ZipFile(root/"products/GarageReady_Buyer_Workbook_v1.zip") as z:
            assert z.testzip() is None and len(z.namelist())==4
        with socket.socket() as s:s.bind(("127.0.0.1",0));port=s.getsockname()[1]
        env={**os.environ,"HOST":"127.0.0.1","PORT":str(port),"DB_PATH":str(root/"state.sqlite"),"ADMIN_PASSWORD":"test-only-local-admin","SANDBOX_API_KEY":"fixture-only","GARAGE_SQUARE_MODE":"disabled"}
        proc=subprocess.Popen(["node",str(root/"server.mjs")],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
        base="http://127.0.0.1:"+str(port)
        try:
            for _ in range(60):
                try:
                    if get(base+"/api/health")[0]==200:break
                except OSError:time.sleep(.05)
            else:raise AssertionError("Server did not start")
            assert get(base+"/garage/")[0]==200
            assert json.loads(get(base+"/garage/config")[1])=={"mode":"disabled","amount":999,"currency":"USD","support":"","available":False}
            assert get(base+"/garage/orders","POST",b'{"sku":"garage-ready-inspection-v1"}',{"Origin":base,"Content-Type":"application/json"})[0]==403
            assert get(base+"/garage/download/"+"x"*43)[0]==404
            code,_=get(base+"/api/garage-square");assert code==401
            code,raw=get(base+"/api/garage-square",headers={"Authorization":"Bearer fixture-only"});assert code==200 and json.loads(raw)["settlementVerified"] is False
            assert json.loads(get(base+"/api/health")[1])["livePayments"] is False
            print("PASS installed 918 Pay: actual workbook, storefront served, checkout disabled, unauthorized admin/download rejected, sandbox health unaffected.")
        finally:proc.terminate();proc.wait(timeout=10)
