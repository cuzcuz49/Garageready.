import json,pathlib,sqlite3,tempfile,unittest
from affiliate import links,redirect
class TestAffiliate(unittest.TestCase):
 def test_approved_only_and_click_not_money(self):
    with tempfile.TemporaryDirectory() as d:
      root=pathlib.Path(d);db=root/"count.db"
      (root/"affiliates.json").write_text(json.dumps([{"id":"valid","title":"Test","url":"https://example.test/offer","program":"Fixture","approved":True},{"id":"pending","title":"Pending","url":"https://example.test/p","program":"Fixture","approved":False},{"id":"unsafe","title":"Unsafe","url":"javascript:alert(1)","program":"Fixture","approved":True}]))
      self.assertEqual([x["id"] for x in links(root)],["valid"])
      self.assertIsNone(redirect(root,db,"pending"));self.assertIsNone(redirect(root,db,"unsafe"))
      self.assertEqual(redirect(root,db,"valid"),"https://example.test/offer")
      self.assertEqual(redirect(root,db,"valid"),"https://example.test/offer")
      with sqlite3.connect(db) as c:self.assertEqual(c.execute("SELECT count FROM affiliate_clicks").fetchone()[0],2)
if __name__=="__main__":unittest.main()
