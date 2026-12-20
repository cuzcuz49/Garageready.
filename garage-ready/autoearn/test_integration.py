import argparse, importlib.util, io, json, os, pathlib, subprocess, sys, tempfile, time, urllib.request, urllib.error, zipfile
from install_profile import install
def request(base,path,data=None):
    r=urllib.request.Request(base+path,data=None if data is None else json.dumps(data).encode(),headers={"Content-Type":"application/json"})
    try:
        with urllib.request.urlopen(r,timeout=5) as x:return x.status,x.read()
    except urllib.error.HTTPError as e:return e.code,e.read()
def main(archive):
 with tempfile.TemporaryDirectory() as td:
    root=pathlib.Path(td)/"garage";install(archive,root)
    env={**os.environ,"AUTOEARN_MODE":"demo","AUTOEARN_ORIGIN":"http://127.0.0.1:19181","AUTOEARN_DB":str(root/"state.sqlite")}
    p=subprocess.Popen([sys.executable,str(root/"autoearn.py"),"serve","--port","19181"],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    base=env["AUTOEARN_ORIGIN"]
    try:
      for _ in range(40):
        try:
          if request(base,"/health")[0]==200:break
        except OSError:time.sleep(.1)
      else:raise AssertionError("backend failed to start")
      status,raw=request(base,"/api/catalog");cat=json.loads(raw);assert status==200 and cat["mode"]=="demo" and len(cat["products"])==1
      prod=cat["products"][0];assert prod["price_cents"]==999
      assert request(base,"/api/checkout",{"product_id":"unknown"})[0]==400
      status,raw=request(base,"/api/checkout",{"product_id":prod["id"]});assert status==201
      token=json.loads(raw)["receipt"].split("/")[-1]
      assert request(base,"/download/"+token)[0]==403
      assert request(base,"/demo/pay/"+token,{})[0]==200
      assert json.loads(request(base,"/api/order/"+token)[1])["state"]=="paid"
      status,payload=request(base,"/download/"+token);assert status==200
      with zipfile.ZipFile(io.BytesIO(payload)) as z:assert set(z.namelist())=={"START-HERE.md","inspection.csv","repairs.csv","comparables.csv"}
      assert request(base,"/api/affiliates")[0]==200;assert json.loads(request(base,"/api/affiliates")[1])["links"]==[]
      assert request(base,"/affiliate/unapproved")[0]==404
      # Alter a purchased file and ensure digest verification prevents delivery.
      path=root/"products"/"GarageReady_Buyer_Workbook_v1.zip";path.write_bytes(b"tampered")
      assert request(base,"/download/"+token)[0]==403
      print("PASS: demo catalog, fixed price, unknown SKU rejection, unpaid blocked, simulated paid, ZIP delivery, tampered file blocked, affiliate fail-closed.")
    finally:p.terminate();p.wait(timeout=10)
    # Prove a live mode cannot start without merchant credentials/payout confirmation.
    r=subprocess.run([sys.executable,str(root/"autoearn.py"),"summary"],env={**env,"AUTOEARN_MODE":"live","AUTOEARN_DB":str(root/"live.sqlite")},capture_output=True);assert r.returncode!=0
    print("PASS: live payment startup blocked without merchant credentials. No real payment.")
if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("archive",type=pathlib.Path);main(parser.parse_args().archive)
