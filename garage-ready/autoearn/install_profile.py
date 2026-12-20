"""Garage Ready isolated AutoEarn profile. © Matthew Blake Ward / 918 Technologies.
Consumes the saved original AutoEarn archive; never changes the existing service.
"""
import argparse, hashlib, json, pathlib, re, zipfile, csv, io
PIN="c4abed01a7eff7dfa5d554650527c294ad0175478ef8a5fdd1928e97d5ee4e94"
SKU="garage-ready-inspection-v1"
PRICE=999
def exact(text, old, new):
    if text.count(old)!=1: raise ValueError("Unexpected source revision")
    return text.replace(old,new,1)
def workbook(path):
    check=[
        ("Identity","VIN/title/ownership records match"),("History","Maintenance evidence and mileage consistency"),
        ("Exterior","Photos, damage and glass"),("Tires","Visible condition; shop checks if concerns"),
        ("Brakes","Independent brake inspection and warning lights"),("Steering","Independent steering/suspension inspection"),
        ("Structure","Rust or collision concerns"),("Engine","Leaks, warning messages and abnormal noises"),
        ("Transmission","Symptoms during safe evaluation"),("Electrical","Lights and accessories"),
        ("Recall","Verify exact VIN at nhtsa.gov/recalls"),("PPI","Qualified independent inspection")]
    out=io.StringIO();w=csv.writer(out);w.writerow(["Area","Observation","Status (unknown/pass/concern/fail)","Evidence","Shop quote"]);w.writerows([a,b,"unknown","",""] for a,b in check)
    repairs=io.StringIO();w=csv.writer(repairs);w.writerow(["Repair","Quote source","Low USD","High USD","Confirmed date","Notes"]);w.writerows([["","","","","",""] for _ in range(12)])
    comps=io.StringIO();w=csv.writer(comps);w.writerow(["Listing URL","Year","Make","Model","Trim","Mileage","Condition","Asking price USD","Date checked"]);w.writerows([[""]*9 for _ in range(8)])
    guide="""# Garage Ready Buyer Workbook
© 918 Technologies / Matthew Blake Ward. Personal-use license for purchaser.
This original kit helps organize observations, quotes and comparable listings. It is not a mechanical inspection, title certification, or guarantee of a safe purchase. Never continue a test drive with suspected safety-critical faults. Arrange an independent inspection. No payment information belongs in these worksheets.
## Negotiation
Record comparable local prices, actual written quotes, and remaining budget after taxes/fees. Do not treat an unknown repair range as zero. Ask seller for maintenance records, title history and inspection access. Do not commit to purchase before resolving critical concerns.
## Printable use
Open inspection.csv, repairs.csv and comparables.csv in a spreadsheet or print them. Record every unverified item as unknown. Save quotes and photos separately. Check VIN-specific recall status at https://www.nhtsa.gov/recalls.
"""
    with zipfile.ZipFile(path,"w",zipfile.ZIP_DEFLATED) as z:
        for n,d in {"START-HERE.md":guide,"inspection.csv":out.getvalue(),"repairs.csv":repairs.getvalue(),"comparables.csv":comps.getvalue()}.items():
            info=zipfile.ZipInfo(n,date_time=(2026,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,d)
def install(archive, dest):
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=PIN:raise ValueError("AutoEarn archive does not match audited version")
    if dest.exists():raise ValueError("Destination exists; use a new isolated directory")
    dest.mkdir(parents=True)
    allow=("autoearn.py","public/app.js","public/index.html","public/order.html","public/demo.html","public/style.css","deploy/Caddyfile.example","deploy/918-autoearn.service")
    with zipfile.ZipFile(archive) as z:
        for name in allow:
            p=dest/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(z.read("918-AutoEarn/"+name))
    p=dest/"autoearn.py";s=p.read_text()
    s=exact(s,'α.ετικέτα!="$copwatch918"','α.ετικέτα!="YES"')
    s=exact(s,'linked $copwatch918 payout confirmation required','confirmed merchant payout account required')
    s=exact(s,'AUTOEARN_CONFIRMED_CASHTAG','AUTOEARN_CONFIRMED_PAYOUT')
    s=exact(s,'"cash_app_pay":True','"cash_app_pay":os.environ.get("GARAGE_CASH_APP_PAY","NO")=="YES"')
    # Add strictly operator-approved links and non-personal aggregate counters. No click = revenue assumption.
    s=exact(s,'if γ=="/api/catalog":','''if γ=="/api/affiliates":
                    from affiliate import links
                    return β.απάντηση(200,κ({"links":links(Π),"disclosure":"We may earn a commission on qualifying purchases."}))
                if γ.startswith("/affiliate/"):
                    from affiliate import redirect
                    δ=redirect(Π,α.ρ.βάσις,γ.split("/")[-1])
                    if not δ:return β.απάντηση(404,κ({"error":"Affiliate link unavailable"}))
                    return β.απάντηση(302,b"","text/plain",{"Location":δ})
                if γ=="/api/catalog":''')
    p.write_text(s)
    p=dest/"public/index.html";s=p.read_text().replace('918 AutoEarn | Digital shop','Garage Ready | Inspection kit').replace('Practical tools.<br>Ready to download.','Garage Ready<br>Buyer workbook').replace('Reusable digital kits for independent businesses, contract research and field work.','Original vehicle inspection, repair-quote and comparison worksheets.').replace('not professional advice or a guarantee of contracts or income.','not mechanical inspections or guarantees of vehicle safety.').replace('</main>','<section class="terms"><h2>Recommended resources</h2><p>We may earn a commission from qualifying purchases. No paid relationship is implied unless a link is listed.</p><div id="affiliateLinks"></div></section></main>')
    p.write_text(s)
    p=dest/"public/app.js";s=p.read_text()+'''
if(document.body.dataset.page==="shop"){fetch("/api/affiliates").then(r=>r.json()).then(data=>{const el=document.getElementById("affiliateLinks");for(const item of data.links||[]){const a=document.createElement("a");a.href="/affiliate/"+encodeURIComponent(item.id);a.rel="sponsored nofollow noopener";a.textContent=item.title;const p=document.createElement("p");p.append(a);el.append(p);}if(!el.childNodes.length)el.textContent="No approved affiliate offers are currently configured.";}).catch(()=>{});}
'''
    p.write_text(s)
    (dest/"products").mkdir();workbook(dest/"products"/"GarageReady_Buyer_Workbook_v1.zip")
    (dest/"catalog.json").write_text(json.dumps([{"id":SKU,"title":"Garage Ready Buyer Workbook","description":"Printable inspection checklist, repair quote tracker, comparable listings and buying guide.","price_cents":PRICE,"file":"GarageReady_Buyer_Workbook_v1.zip","category":"Used-car buying","contents":["Inspection worksheet","Repair quote worksheet","Comparable listing tracker","Negotiation and safety guide"]}],indent=2))
    (dest/"affiliate.py").write_bytes((pathlib.Path(__file__).parent/"affiliate.py").read_bytes())
    (dest/"affiliates.json").write_text("[]\n")
    (dest/"deploy/garage.env.example").write_text((pathlib.Path(__file__).parent/"garage.env.example").read_text())
    # Keep service generated separately; never overwrite another AutoEarn installation.
    (dest/"deploy/918-autoearn.service").unlink()
    (dest/"deploy/garage-autoearn.service").write_text("""[Unit]
Description=Garage Ready AutoEarn isolated profile
After=network-online.target
[Service]
User=garage-autoearn
Group=garage-autoearn
WorkingDirectory=/opt/garage-autoearn
EnvironmentFile=/etc/garage-autoearn.env
ExecStart=/usr/bin/python3 /opt/garage-autoearn/autoearn.py serve --host 127.0.0.1 --port 9181
Restart=on-failure
NoNewPrivileges=yes
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/garage-autoearn
[Install]
WantedBy=multi-user.target
""")
if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("archive",type=pathlib.Path);parser.add_argument("destination",type=pathlib.Path)
    args=parser.parse_args();install(args.archive,args.destination)
