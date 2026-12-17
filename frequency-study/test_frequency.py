import unittest
from frequency import Area,Battery,demo,run,summary


class FrequencyTests(unittest.TestCase):
    def test_steady_when_no_loss(self):
        self.assertTrue(all(row["frequency_hz"]==60 for row in run(loss_mw=0)))

    def test_initial_rate_matches_swing_equation(self):
        r=run(battery=Battery(max_mw=0),dt=.001,end=1.01)
        k=1000
        self.assertAlmostEqual((r[k+1]["frequency_hz"]-r[k]["frequency_hz"])/.001,-1.125,places=2)

    def test_energy_conservation_and_caps(self):
        b=Battery(usable_dc_mwh=.008)
        trace=run(battery=b)
        dc=sum(row["battery_mw"]*.02/(3600*b.eta) for row in trace[1:])
        self.assertAlmostEqual(trace[0]["dc_mwh"]-trace[-1]["dc_mwh"],dc,places=9)
        self.assertTrue(all(0<=r["battery_mw"]<=b.max_mw and r["dc_mwh"]>=0 for r in trace))
        self.assertAlmostEqual(trace[-1]["dc_mwh"],0.)

    def test_supported_nadir_and_energy_limited_case(self):
        a=demo()
        baseline,bess,limited=map(lambda label:summary(a[label])[0],a)
        self.assertGreater(bess,baseline)
        self.assertLess(limited,bess)

    def test_half_step_agreement(self):
        a,b=demo(.02),demo(.01)
        for label in a:
            self.assertAlmostEqual(summary(a[label])[0],summary(b[label])[0],delta=.003)

    def test_bad_step_or_limits_rejected(self):
        with self.assertRaises(ValueError):
            run(event=1.011)
        with self.assertRaises(ValueError):
            run(area=Area(inertia_s=0))
