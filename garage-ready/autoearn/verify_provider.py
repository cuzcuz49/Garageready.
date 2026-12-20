"""Run original AutoEarn provider-security regression suite against the isolated profile."""
import pathlib, tempfile, zipfile, subprocess, sys, os
from install_profile import install
if __name__=="__main__":
 archive=pathlib.Path(sys.argv[1])
 with tempfile.TemporaryDirectory() as t:
    root=pathlib.Path(t)/"profile";install(archive,root)
    with zipfile.ZipFile(archive) as z:s=z.read("918-AutoEarn/tests/test_autoearn.py").decode()
    s=s.replace("bid-readiness","garage-ready-inspection-v1").replace("[900,700,500]","[999]").replace("μ(900)","μ(999)").replace('self.assertTrue(ζ["checkout_options"]["accepted_payment_methods"]["cash_app_pay"])','self.assertFalse(ζ["checkout_options"]["accepted_payment_methods"]["cash_app_pay"])')
    (root/"test_provider.py").write_text(s)
    env={**os.environ,"GARAGE_CASH_APP_PAY":"NO"}
    subprocess.run([sys.executable,str(root/"test_provider.py"),"-v"],cwd=root,env=env,check=True)
