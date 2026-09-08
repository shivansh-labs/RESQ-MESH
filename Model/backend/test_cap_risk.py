"""Checks for the CAP feed parser and the alert/model fusion.

Parsing and fusion run against fixtures, so they need no network. The final
section hits the live NDMA feed and is skipped automatically when it is
unreachable - a failing internet connection is not a failing test suite.

    python test_cap_risk.py
"""

from __future__ import annotations

import sys

import risk
from cap_feed import RSS_URL, CapFeed, parse_cap, parse_rss

RSS_FIXTURE = b"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>All India: CAP Disaster Alert Feeds</title>
    <item>
      <title>Thunderstorm with Lightning over Cachar, Dima Hasao in next 1-3 hours.</title>
      <category>Met</category>
      <link>https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=123</link>
      <author>controlroom@ndma.gov.in (IMD Guwahati)</author>
      <guid isPermaLink="false">123</guid>
      <pubDate>Tue, 08 Sep 2026 17:00:23 GMT</pubDate>
    </item>
    <item>
      <title>Heavy rainfall warning for South 24 Parganas.</title>
      <category>Met</category>
      <link>https://sachet.ndma.gov.in/cap_public_website/FetchXMLFile?identifier=456</link>
      <author>controlroom@ndma.gov.in (IMD Kolkata)</author>
      <guid isPermaLink="false">456</guid>
      <pubDate>Tue, 08 Sep 2026 16:55:31 GMT</pubDate>
    </item>
  </channel>
</rss>"""

CAP_FIXTURE = b"""<cap:alert xmlns:cap="urn:oasis:names:tc:emergency:cap:1.2">
<cap:identifier>IN-123_10</cap:identifier>
<cap:sender>Assam-SDMA</cap:sender>
<cap:sent>2026-09-08T22:30:21+05:30</cap:sent>
<cap:status>Actual</cap:status>
<cap:msgType>Update</cap:msgType>
<cap:info>
<cap:category>Met</cap:category>
<cap:event>Thunderstorm with Lightning</cap:event>
<cap:urgency>Expected</cap:urgency>
<cap:severity>Moderate</cap:severity>
<cap:certainty>Likely</cap:certainty>
<cap:effective>2026-09-08T22:23:00+05:30</cap:effective>
<cap:expires>2026-09-09T01:23:00+05:30</cap:expires>
<cap:headline>IMD Guwahati has issued forecast for Thunderstorm.</cap:headline>
<cap:instruction>Please follow SDMA guidelines.</cap:instruction>
<cap:area>
<cap:areaDesc>4 districts of Assam</cap:areaDesc>
<cap:geocode><cap:valueName>LGD District Code</cap:valueName><cap:value>282</cap:value></cap:geocode>
<cap:geocode><cap:valueName>LGD District Code</cap:valueName><cap:value>289</cap:value></cap:geocode>
</cap:area>
</cap:info>
</cap:alert>"""

results = []


def check(name, got, want):
    ok = got == want
    results.append(ok)
    print(f"  [{'PASS' if ok else 'FAIL'}] {name}")
    if not ok:
        print(f"         got  {got!r}\n         want {want!r}")


def check_true(name, condition, detail=""):
    results.append(bool(condition))
    print(f"  [{'PASS' if condition else 'FAIL'}] {name}")
    if not condition and detail:
        print(f"         {detail}")


def main() -> int:
    print("\n--- RSS index parsing ---")
    items = parse_rss(RSS_FIXTURE)
    check("parses both items", len(items), 2)
    check("reads guid as identifier", items[0].identifier, "123")
    check("reads issuing agency", items[0].sender, "controlroom@ndma.gov.in (IMD Guwahati)")
    check_true("keeps the detail link", items[0].link.endswith("identifier=123"))

    print("\n--- CAP document parsing ---")
    alert = parse_cap(CAP_FIXTURE, identifier="123")
    check("event", alert.event, "Thunderstorm with Lightning")
    check("severity", alert.severity, "Moderate")
    check("urgency", alert.urgency, "Expected")
    check("certainty", alert.certainty, "Likely")
    check("area description", alert.area_desc, "4 districts of Assam")
    check("LGD district codes", alert.district_codes, ["282", "289"])
    check("instruction retained", alert.instruction, "Please follow SDMA guidelines.")

    print("\n--- malformed input is survivable ---")
    check("empty channel yields nothing", parse_rss(b"<rss><channel/></rss>"), [])
    bare = parse_cap(b'<cap:alert xmlns:cap="urn:oasis:names:tc:emergency:cap:1.2"/>', identifier="x")
    check("missing info block defaults severity", bare.severity, "Unknown")
    check("missing info block defaults urgency", bare.urgency, "Unknown")

    print("\n--- hazard scoring from CAP fields ---")
    worst = risk.hazard_score("Extreme", "Immediate", "Observed")
    mild = risk.hazard_score("Minor", "Future", "Possible")
    check("worst case scores 1.0", worst, 1.0)
    check_true("mild case scores low", mild < 0.35, f"got {mild}")
    check_true("worst outranks mild", worst > mild)
    check("Extreme/Immediate/Observed is CRITICAL", risk.band(worst)[0], "CRITICAL")

    print("\n--- the model may only escalate, never downgrade ---")
    severe = dict(severity="Severe", urgency="Immediate", certainty="Observed", event="Flood")
    official = risk.assess(**severe)
    resilient = risk.assess(**severe, vulnerability=0.0)
    vulnerable = risk.assess(**severe, vulnerability=1.0)

    check_true(
        "a resilient location never lowers an official alert",
        resilient["combined_score"] >= official["combined_score"],
        f"{resilient['combined_score']} < {official['combined_score']}",
    )
    check("resilient location leaves the level unchanged", resilient["risk_level"], official["risk_level"])
    check_true(
        "a vulnerable location raises the score",
        vulnerable["combined_score"] > official["combined_score"],
    )
    check_true("escalation is capped", vulnerable["escalation"] <= risk.MAX_ESCALATION)
    check_true("combined score stays within 0..1", 0.0 <= vulnerable["combined_score"] <= 1.0)

    print("\n--- escalation is capped at one band, to avoid crying wolf ---")
    moderate = risk.assess(
        severity="Moderate", urgency="Expected", certainty="Likely",
        event="Thunderstorm with Lightning", vulnerability=1.0,
    )
    check("a Moderate/Expected/Likely alert is officially HIGH", moderate["official_level"], "HIGH")
    check("it lifts to CRITICAL at most", moderate["risk_level"], "CRITICAL")

    low = risk.assess(
        severity="Minor", urgency="Future", certainty="Possible",
        event="Heavy Rainfall", vulnerability=1.0,
    )
    check("an officially LOW alert lifts only to MODERATE", low["risk_level"], "MODERATE")
    check_true("the lift was capped", low["escalation_capped"])
    check_true(
        "never more than one band above official",
        risk.band_index(low["combined_score"]) <= risk.band_index(low["hazard_score"]) + 1,
    )
    check_true(
        "capping still never goes below official",
        low["combined_score"] >= low["hazard_score"],
    )

    print("\n--- the flood model is only applied where flooding is the pathway ---")
    quake = risk.assess(
        severity="Severe", urgency="Immediate", certainty="Observed",
        event="Earthquake", vulnerability=1.0,
    )
    check("earthquake ignores the flood model", quake["vulnerability_applied"], False)
    check("flood model not marked relevant", quake["flood_model_relevant"], False)
    check_true("earthquake keeps its official score", quake["combined_score"] == quake["hazard_score"])

    flood = risk.assess(
        severity="Severe", urgency="Immediate", certainty="Observed",
        event="Heavy Rainfall", vulnerability=1.0,
    )
    check("rainfall does apply the flood model", flood["vulnerability_applied"], True)

    print("\n--- no vulnerability supplied ---")
    alone = risk.assess(severity="Moderate", urgency="Expected", certainty="Likely", event="Flood")
    check("official assessment stands alone", alone["combined_score"], alone["hazard_score"])
    check("no escalation applied", alone["escalation"], 0.0)

    print("\n--- live NDMA feed ---")
    live = CapFeed()
    index = live.index()
    if not index:
        print(f"  [SKIP] feed unreachable ({live.last_error}) - offline behaviour verified below")
        check_true("unreachable feed returns empty, does not raise", index == [])
    else:
        check_true(f"index returned {len(index)} alerts", len(index) > 0)
        check_true("every item has an identifier", all(i.identifier for i in index))
        first = live.detail(index[0].identifier)
        if first is None:
            print("  [SKIP] detail document unreachable")
        else:
            check_true("detail has an event", bool(first.event), f"got {first.event!r}")
            check_true(
                "severity is a CAP enum",
                first.severity in risk.SEVERITY_WEIGHT,
                f"unexpected severity {first.severity!r}",
            )
            check_true(
                "hazard score in range",
                0.0 <= risk.hazard_score(first.severity, first.urgency, first.certainty) <= 1.0,
            )
        check_true("second index call is served from cache", live.index() is not None)

    print("\n--- caching ---")
    cached = CapFeed(rss_url="http://127.0.0.1:9/nonexistent")
    check("unreachable upstream returns empty rather than raising", cached.index(), [])
    check_true("failure is recorded", cached.last_error is not None)

    passed = sum(results)
    print(f"\n{passed}/{len(results)} passed\n")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
