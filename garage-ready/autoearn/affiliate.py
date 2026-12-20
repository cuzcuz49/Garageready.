"""Approved affiliate links only; aggregate clicks are not commissions."""
import json, re, sqlite3, urllib.parse
def registry(root):
    records=json.loads((root/"affiliates.json").read_text())
    if not isinstance(records,list) or len(records)>100:raise ValueError("Invalid affiliate configuration")
    result={}
    for row in records:
        if not isinstance(row,dict) or row.get("approved") is not True:continue
        slug,title,url,program=(row.get(k,"") for k in ("id","title","url","program"))
        if not all(isinstance(x,str) for x in (slug,title,url,program)):continue
        u=urllib.parse.urlsplit(url)
        if not re.fullmatch(r"[a-z0-9-]{1,60}",slug) or not 1<=len(title)<=120 or not 1<=len(program)<=120 or u.scheme!="https" or not u.hostname or u.username or u.password or len(url)>2000 or any(ord(c)<33 for c in url):continue
        if slug in result:raise ValueError("Duplicate affiliate identifier")
        result[slug]={"id":slug,"title":title,"url":url,"program":program}
    return result
def links(root):
    return [{"id":r["id"],"title":r["title"],"program":r["program"]} for r in registry(root).values()]
def redirect(root,db,slug):
    row=registry(root).get(slug)
    if not row:return None
    with sqlite3.connect(db) as conn:
        conn.execute("CREATE TABLE IF NOT EXISTS affiliate_clicks (id TEXT PRIMARY KEY, count INTEGER NOT NULL)")
        conn.execute("INSERT INTO affiliate_clicks VALUES (?,1) ON CONFLICT(id) DO UPDATE SET count=count+1",(slug,))
    return row["url"]
