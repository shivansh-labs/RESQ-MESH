"""Client for the NDMA SACHET CAP alert feed.

    https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml

The RSS index is cheap and carries a headline per alert. The `link` on each item
points at a full CAP 1.2 XML document with the fields that actually matter -
event, severity, urgency, certainty, validity window and affected districts.

Two things this module takes seriously:

* **Never raise at the caller.** This sits in a disaster-response path. If NDMA is
  unreachable the app must degrade to the last good data, not return a 500.
* **Do not hammer the upstream.** Everything is cached with a TTL, and detail
  documents are fetched only when asked for.
"""

from __future__ import annotations

import logging
import threading
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from dataclasses import dataclass, field, asdict
from typing import Any, Dict, List, Optional

log = logging.getLogger(__name__)

RSS_URL = "https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml"
CAP_NS = {"cap": "urn:oasis:names:tc:emergency:cap:1.2"}

# The feed updates every few minutes; alerts are valid for hours.
INDEX_TTL_SECONDS = 300
DETAIL_TTL_SECONDS = 1800
HTTP_TIMEOUT_SECONDS = 15
USER_AGENT = "RESQ-MESH/1.0 (disaster alert aggregation)"


@dataclass
class FeedItem:
    """One row of the RSS index - cheap to obtain, headline only."""

    identifier: str
    headline: str
    category: str
    sender: str
    published: str
    link: str


@dataclass
class Alert:
    """A full CAP alert, flattened to the fields RESQ-MESH uses."""

    identifier: str
    sender: str = ""
    sent: str = ""
    status: str = ""
    msg_type: str = ""
    category: str = ""
    event: str = ""
    urgency: str = "Unknown"
    severity: str = "Unknown"
    certainty: str = "Unknown"
    effective: str = ""
    onset: str = ""
    expires: str = ""
    headline: str = ""
    instruction: str = ""
    area_desc: str = ""
    district_codes: List[str] = field(default_factory=list)
    link: str = ""

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


def _text(node: Optional[ET.Element], path: str, ns: Optional[dict] = None) -> str:
    if node is None:
        return ""
    found = node.find(path, ns) if ns else node.find(path)
    return (found.text or "").strip() if found is not None and found.text else ""


def _http_get(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=HTTP_TIMEOUT_SECONDS) as response:
        return response.read()


def parse_rss(payload: bytes) -> List[FeedItem]:
    """Parse the RSS index. Malformed individual items are skipped, not fatal."""
    items: List[FeedItem] = []
    root = ET.fromstring(payload)
    for item in root.iterfind("./channel/item"):
        guid = _text(item, "guid")
        link = _text(item, "link")
        if not guid and not link:
            continue
        items.append(
            FeedItem(
                identifier=guid,
                headline=_text(item, "title"),
                category=_text(item, "category"),
                sender=_text(item, "author"),
                published=_text(item, "pubDate"),
                link=link,
            )
        )
    return items


def parse_cap(payload: bytes, identifier: str = "", link: str = "") -> Alert:
    """Parse a full CAP 1.2 document into an [Alert]."""
    root = ET.fromstring(payload)
    info = root.find("cap:info", CAP_NS)
    area = info.find("cap:area", CAP_NS) if info is not None else None

    districts: List[str] = []
    if area is not None:
        for geocode in area.iterfind("cap:geocode", CAP_NS):
            name = _text(geocode, "cap:valueName", CAP_NS)
            value = _text(geocode, "cap:value", CAP_NS)
            if value and "district" in name.lower():
                districts.append(value)

    return Alert(
        identifier=_text(root, "cap:identifier", CAP_NS) or identifier,
        sender=_text(root, "cap:sender", CAP_NS),
        sent=_text(root, "cap:sent", CAP_NS),
        status=_text(root, "cap:status", CAP_NS),
        msg_type=_text(root, "cap:msgType", CAP_NS),
        category=_text(info, "cap:category", CAP_NS),
        event=_text(info, "cap:event", CAP_NS),
        urgency=_text(info, "cap:urgency", CAP_NS) or "Unknown",
        severity=_text(info, "cap:severity", CAP_NS) or "Unknown",
        certainty=_text(info, "cap:certainty", CAP_NS) or "Unknown",
        effective=_text(info, "cap:effective", CAP_NS),
        onset=_text(info, "cap:onset", CAP_NS),
        expires=_text(info, "cap:expires", CAP_NS),
        headline=_text(info, "cap:headline", CAP_NS),
        instruction=_text(info, "cap:instruction", CAP_NS),
        area_desc=_text(area, "cap:areaDesc", CAP_NS),
        district_codes=districts,
        link=link,
    )


class CapFeed:
    """Cached reader for the SACHET feed. Safe to share across requests."""

    def __init__(
        self,
        rss_url: str = RSS_URL,
        index_ttl: int = INDEX_TTL_SECONDS,
        detail_ttl: int = DETAIL_TTL_SECONDS,
    ) -> None:
        self.rss_url = rss_url
        self.index_ttl = index_ttl
        self.detail_ttl = detail_ttl
        self._lock = threading.Lock()
        self._index: List[FeedItem] = []
        self._index_at: float = 0.0
        self._details: Dict[str, tuple] = {}
        self.last_error: Optional[str] = None
        self.last_success: Optional[float] = None

    # ----------------------------------------------------------------- index

    def index(self, force: bool = False) -> List[FeedItem]:
        """Current alert index. Returns the last good data if the fetch fails."""
        with self._lock:
            fresh = time.time() - self._index_at < self.index_ttl
            if self._index and fresh and not force:
                return list(self._index)

        try:
            items = parse_rss(_http_get(self.rss_url))
        except (urllib.error.URLError, ET.ParseError, OSError) as exc:
            # Serving stale alerts beats serving none.
            self.last_error = f"{type(exc).__name__}: {exc}"
            log.warning("CAP index fetch failed, serving cached: %s", self.last_error)
            with self._lock:
                return list(self._index)

        with self._lock:
            self._index = items
            self._index_at = time.time()
            self.last_success = self._index_at
            self.last_error = None
            return list(items)

    # ---------------------------------------------------------------- detail

    def detail(self, identifier: str) -> Optional[Alert]:
        """Full CAP document for one alert, or None if it cannot be retrieved."""
        with self._lock:
            cached = self._details.get(identifier)
            if cached and time.time() - cached[1] < self.detail_ttl:
                return cached[0]

        item = next((i for i in self.index() if i.identifier == identifier), None)
        if item is None or not item.link:
            return None

        try:
            alert = parse_cap(_http_get(item.link), identifier=identifier, link=item.link)
        except (urllib.error.URLError, ET.ParseError, OSError) as exc:
            self.last_error = f"{type(exc).__name__}: {exc}"
            log.warning("CAP detail fetch failed for %s: %s", identifier, self.last_error)
            with self._lock:
                stale = self._details.get(identifier)
            return stale[0] if stale else None

        with self._lock:
            self._details[identifier] = (alert, time.time())
        return alert

    def alerts(self, limit: int = 20) -> List[Alert]:
        """Full detail for the most recent alerts. Each is one upstream request."""
        results: List[Alert] = []
        for item in self.index()[: max(0, limit)]:
            alert = self.detail(item.identifier)
            if alert is not None:
                results.append(alert)
        return results

    def health(self) -> Dict[str, Any]:
        with self._lock:
            return {
                "cached_alerts": len(self._index),
                "cached_details": len(self._details),
                "age_seconds": round(time.time() - self._index_at, 1) if self._index_at else None,
                "last_error": self.last_error,
            }
