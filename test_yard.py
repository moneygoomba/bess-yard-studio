import unittest
from yard import BLOCKS, CASES, replay, Event


class YardTests(unittest.TestCase):
    def test_fixture_has_eight_blocks(self):
        self.assertEqual(len(BLOCKS),8)
        self.assertEqual(sum(b.mw for b in BLOCKS),32)
        self.assertEqual(len(set(b.feeder for b in BLOCKS)),4)

    def test_feeder_fault_is_exact_and_recovery_visible(self):
        rows=replay(CASES["feeder"],"adaptive")
        outage=next(r for r in rows if r["start"]==24)
        self.assertAlmostEqual(outage["delivered"],24)
        self.assertTrue(all(b["mw"]==0 for b in outage["blocks"][2:4]))
        self.assertEqual(next(r["active"] for r in rows if r["start"]==72),[])

    def test_unaligned_thermal_event_sets_exact_boundary(self):
        row=next(r for r in replay(CASES["compound"],"adaptive") if r["start"]==43)
        self.assertAlmostEqual(row["blocks"][5]["limit"],1.4)
        self.assertEqual(len(row["active"]),2)

    def test_conservation_and_limits_across_all_cases(self):
        for case in CASES.values():
            for policy in ("fixed","adaptive"):
                last=sum(b.initial for b in BLOCKS)
                for row in replay(case,policy):
                    energy=sum(r["mwh"] for r in row["blocks"])
                    self.assertAlmostEqual(last-energy,row["ac"]+row["loss"])
                    self.assertLessEqual(row["delivered"],row["requested"]+1e-8)
                    for r,b in zip(row["blocks"],BLOCKS):
                        self.assertGreaterEqual(r["mwh"]+1e-8,b.reserve)
                        self.assertLessEqual(r["mw"],r["limit"]+1e-8)
                    last=energy

    def test_adaptive_recovers_feeder_case_energy(self):
        loss=lambda p:sum(r["miss"] for r in replay(CASES["feeder"],p))
        self.assertGreater(loss("fixed")-loss("adaptive"),2)

    def test_invalid_target_rejected(self):
        with self.assertRaises(ValueError):
            replay([Event(1,2,"missing",0,"test")],"fixed")
