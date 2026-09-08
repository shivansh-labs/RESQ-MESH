import { useState } from "react";
import "./styles/tokens.css";
import "./App.css";

const alerts = [
  {
    id: 1,
    severity: "Severe",
    type: "Flash Flood",
    title: "Flash Flood Warning",
    area: "Low-lying areas near your location",
    time: "2 min ago",
    color: "danger",
    actions: [
      "Move to higher ground immediately.",
      "Do not walk or drive through flood water.",
      "Keep your phone charged and stay updated.",
      "If evacuation is advised, leave early."
    ]
  },
  {
    id: 2,
    severity: "Watch",
    type: "Heavy Rain",
    title: "Heavy Rain Watch",
    area: "New Delhi region",
    time: "18 min ago",
    color: "watch",
    actions: [
      "Avoid unnecessary travel.",
      "Stay away from drains and low-lying roads.",
      "Keep emergency supplies ready."
    ]
  },
  {
    id: 3,
    severity: "Monitoring",
    type: "Extreme Heat",
    title: "Heat Advisory",
    area: "Delhi NCR",
    time: "1 hr ago",
    color: "watch",
    actions: [
      "Stay hydrated.",
      "Avoid prolonged outdoor activity.",
      "Stay in a cool or shaded place."
    ]
  }
];

const places = [
  {
    id: 1,
    name: "Community Relief Centre",
    distance: "0.8 km",
    capacity: "120 people",
    status: "Open",
    address: "Main Community Hall"
  },
  {
    id: 2,
    name: "Government School Shelter",
    distance: "1.4 km",
    capacity: "250 people",
    status: "Open",
    address: "Sector 12 Government School"
  },
  {
    id: 3,
    name: "District Emergency Centre",
    distance: "2.1 km",
    capacity: "180 people",
    status: "Open",
    address: "District Emergency Complex"
  }
];

const guides = {
  Flood: {
    before: [
      "Keep important documents and medicines accessible.",
      "Charge your phone and power bank.",
      "Move valuables to a higher level."
    ],
    during: [
      "Move to higher ground.",
      "Stay away from flowing water.",
      "Never drive through flooded roads.",
      "Follow official evacuation instructions."
    ],
    after: [
      "Return only when authorities say it is safe.",
      "Avoid damaged electrical equipment.",
      "Continue monitoring official alerts."
    ]
  },

  Cyclone: {
    before: [
      "Secure loose objects around your home.",
      "Charge phones and emergency lights.",
      "Keep drinking water and essential supplies ready."
    ],
    during: [
      "Stay indoors and away from windows.",
      "Do not go outside during temporary calm.",
      "Follow official evacuation instructions."
    ],
    after: [
      "Avoid fallen wires and damaged structures.",
      "Do not travel unless necessary.",
      "Wait for official clearance."
    ]
  },

  "Extreme Heat": {
    before: [
      "Keep drinking water available.",
      "Plan outdoor activities during cooler hours.",
      "Keep your home cool and ventilated."
    ],
    during: [
      "Move to a cool or shaded place.",
      "Drink water regularly.",
      "Avoid strenuous outdoor activity.",
      "Check on children and elderly people."
    ],
    after: [
      "Continue hydrating.",
      "Rest in a cool place.",
      "Seek help if someone remains unwell."
    ]
  },

  "General Emergency": {
    before: [
      "Know your nearest safe place.",
      "Keep emergency contacts available.",
      "Keep your phone charged."
    ],
    during: [
      "Stay calm and assess the situation.",
      "Follow official instructions.",
      "Move away from immediate danger.",
      "Help others only when it is safe to do so."
    ],
    after: [
      "Wait for official information.",
      "Avoid unsafe or damaged areas.",
      "Report if you need assistance."
    ]
  }
};

function App() {
  const [screen, setScreen] = useState("home");
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState(alerts[0]);
  const [selectedPlace, setSelectedPlace] = useState(places[0]);
  const [guideHazard, setGuideHazard] = useState("Flood");
  const [guideSection, setGuideSection] = useState("during");
  const [safe, setSafe] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  const openAlert = (alert) => {
    setSelectedAlert(alert);
    setScreen("alert");
  };

  const openPlace = (place) => {
    setSelectedPlace(place);
    setScreen("place");
  };

  const openGuide = (hazard = "Flood") => {
    setGuideHazard(hazard);
    setScreen("guide");
  };

  const classes = [
    "app",
    emergencyMode ? "emergency-mode" : "",
    largeText ? "large-text" : "",
    highContrast ? "high-contrast" : ""
  ].join(" ");

  return (
    <div className={classes}>

      <header className="header">

        <div
          className="brand"
          onClick={() => setScreen("home")}
          role="button"
          tabIndex="0"
        >
          <div className="logo">R</div>

          <div>
            <div className="brand-name">RESQ</div>
            <div className="location">📍 New Delhi</div>
          </div>
        </div>

        <div className="header-actions">

          <button
            className="mode-btn"
            onClick={() => setEmergencyMode(!emergencyMode)}
          >
            {emergencyMode ? "☀️ Normal" : "🔋 Saver"}
          </button>

          <div className="status">
            <span className="status-dot"></span>
            Online
          </div>

        </div>

      </header>


      <main className="container">

        {screen === "home" && (
          <Home
            emergencyMode={emergencyMode}
            safe={safe}
            setSafe={setSafe}
            setScreen={setScreen}
            openAlert={openAlert}
            openGuide={openGuide}
          />
        )}

        {screen === "alerts" && (
          <Alerts openAlert={openAlert} />
        )}

        {screen === "alert" && (
          <AlertDetail
            alert={selectedAlert}
            openPlace={openPlace}
            openGuide={openGuide}
            setScreen={setScreen}
          />
        )}

        {screen === "places" && (
          <SafePlaces openPlace={openPlace} />
        )}

        {screen === "place" && (
          <PlaceDetail
            place={selectedPlace}
            setScreen={setScreen}
          />
        )}

        {screen === "navigation" && (
          <Navigation
            place={selectedPlace}
            setScreen={setScreen}
          />
        )}

        {screen === "guide" && (
          <SafetyGuide
            hazard={guideHazard}
            setHazard={setGuideHazard}
            section={guideSection}
            setSection={setGuideSection}
            setScreen={setScreen}
          />
        )}

        {screen === "sos" && (
          <SOS
            safe={safe}
            setSafe={setSafe}
            sent={sosSent}
            setSent={setSosSent}
          />
        )}

        {screen === "settings" && (
          <Settings
            emergencyMode={emergencyMode}
            setEmergencyMode={setEmergencyMode}
            largeText={largeText}
            setLargeText={setLargeText}
            highContrast={highContrast}
            setHighContrast={setHighContrast}
          />
        )}

      </main>


      <nav className="bottom-nav">

        <button
          className={`nav-item ${screen === "home" ? "active" : ""}`}
          onClick={() => setScreen("home")}
        >
          🏠
          <span>Home</span>
        </button>

        <button
          className={`nav-item ${["alerts", "alert"].includes(screen) ? "active" : ""}`}
          onClick={() => setScreen("alerts")}
        >
          🚨
          <span>Alerts</span>
        </button>

        <button
          className={`nav-item ${["places", "place", "navigation"].includes(screen) ? "active" : ""}`}
          onClick={() => setScreen("places")}
        >
          📍
          <span>Safe Places</span>
        </button>

        <button
          className={`nav-item ${screen === "guide" ? "active" : ""}`}
          onClick={() => openGuide()}
        >
          ✓
          <span>Guide</span>
        </button>

        <button
          className={`nav-item ${screen === "settings" ? "active" : ""}`}
          onClick={() => setScreen("settings")}
        >
          ⚙
          <span>Settings</span>
        </button>

      </nav>

    </div>
  );
}


/* HOME */

function Home({
  emergencyMode,
  safe,
  setSafe,
  setScreen,
  openAlert,
  openGuide
}) {
  return (
    <>
      <section className="greeting">
        <h1>{emergencyMode ? "Stay calm." : "Good evening"}</h1>
        <p>
          {emergencyMode
            ? "Follow the instructions below."
            : "Your safety information at a glance."}
        </p>
      </section>


      <section className="alert">

        <div className="alert-top">
          <div className="alert-label">⚠ Severe Alert</div>
          <span>Updated 2 min ago</span>
        </div>

        <h2>Flash Flood Warning</h2>

        <p>
          Heavy rainfall may cause flooding in low-lying areas.
          Take protective action immediately.
        </p>

        <div className="alert-actions">

          <button
            className="btn btn-danger"
            onClick={() => openAlert(alerts[0])}
          >
            What to do now
          </button>

          <button
            className="btn btn-light"
            onClick={() => setScreen("places")}
          >
            Find safe place
          </button>

        </div>

      </section>


      <h2 className="section-title">Emergency actions</h2>

      <div className="quick-actions">

        <button
          className={`quick quick-safe ${safe ? "selected-action" : ""}`}
          onClick={() => setSafe(true)}
        >
          {safe ? "✓ You're marked safe" : "✓ I'm Safe"}
        </button>

        <button
          className="quick quick-sos"
          onClick={() => setScreen("sos")}
        >
          🆘 Need Help
        </button>

      </div>


      <h2 className="section-title">Nearest safe place</h2>

      <div className="card safe-card">

        <div className="card-icon">📍</div>

        <div className="card-content">
          <h3>Community Relief Centre</h3>
          <p>0.8 km away · Open · Capacity 120</p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => {
            setScreen("place");
          }}
        >
          View
        </button>

      </div>


      <h2 className="section-title">Stay prepared</h2>

      <div className="grid">

        <Feature
          icon="🚨"
          title="Alerts"
          text="View important disaster warnings around your location."
          action="View alerts"
          onClick={() => setScreen("alerts")}
        />

        <Feature
          icon="📍"
          title="Safe Places"
          text="Find nearby shelters and safe locations, even offline."
          action="Find safe places"
          onClick={() => setScreen("places")}
        />

        <Feature
          icon="✓"
          title="Safety Guide"
          text="Follow simple step-by-step actions during an emergency."
          action="Open guide"
          onClick={() => openGuide()}
        />

        <Feature
          icon="📡"
          title="Offline Mode"
          text="Important safety information remains available without internet."
          action="Learn more"
          onClick={() => setScreen("settings")}
        />

      </div>
    </>
  );
}


/* FEATURE */

function Feature({ icon, title, text, action, onClick }) {
  return (
    <div className="card">

      <div className="card-icon">{icon}</div>

      <h3>{title}</h3>

      <p>{text}</p>

      <button
        className="btn btn-light card-action"
        onClick={onClick}
      >
        {action}
      </button>

    </div>
  );
}


/* ALERTS */

function Alerts({ openAlert }) {
  return (
    <>
      <BackTitle title="Active alerts" />

      <div className="page-intro">
        Alerts relevant to your current location.
      </div>

      <div className="stack">

        {alerts.map((alert) => (
          <button
            className={`list-card severity-${alert.color}`}
            key={alert.id}
            onClick={() => openAlert(alert)}
          >
            <div className="list-icon">⚠</div>

            <div className="list-info">
              <div className="list-label">{alert.severity}</div>
              <h3>{alert.title}</h3>
              <p>{alert.area}</p>
              <small>{alert.time}</small>
            </div>

            <span className="arrow">›</span>
          </button>
        ))}

      </div>
    </>
  );
}


/* ALERT DETAIL */

function AlertDetail({
  alert,
  openPlace,
  openGuide,
  setScreen
}) {
  return (
    <>
      <BackTitle title="Alert details" onBack={() => setScreen("alerts")} />

      <section className={`detail-alert severity-${alert.color}`}>

        <div className="list-label">{alert.severity}</div>

        <h1>{alert.title}</h1>

        <p>{alert.area}</p>

        <small>Updated {alert.time}</small>

      </section>


      <section className="instruction-card">

        <h2>What to do right now</h2>

        <div className="steps">

          {alert.actions.map((action, index) => (
            <div className="step" key={action}>
              <div className="step-number">{index + 1}</div>
              <p>{action}</p>
            </div>
          ))}

        </div>

      </section>


      <section className="card">

        <h3>Need a safe place?</h3>

        <p>
          Find the nearest available shelter and get route guidance.
        </p>

        <button
          className="btn btn-primary card-action"
          onClick={() => openPlace(places[0])}
        >
          📍 Find nearest safe place
        </button>

      </section>


      <section className="card">

        <h3>Need more guidance?</h3>

        <p>
          Open the hazard-specific safety checklist.
        </p>

        <button
          className="btn btn-light card-action"
          onClick={() => openGuide(alert.type === "Flash Flood" ? "Flood" : "General Emergency")}
        >
          ✓ Open safety guide
        </button>

      </section>
    </>
  );
}


/* SAFE PLACES */

function SafePlaces({ openPlace }) {
  return (
    <>
      <BackTitle title="Safe places" />

      <div className="page-intro">
        Nearby shelters saved for offline access.
      </div>

      <div className="map-placeholder">

        <div className="map-grid"></div>

        <div className="map-center">📍</div>

        <div className="map-label">Your location</div>

      </div>


      <div className="stack">

        {places.map((place) => (
          <button
            className="list-card"
            key={place.id}
            onClick={() => openPlace(place)}
          >
            <div className="list-icon">🏠</div>

            <div className="list-info">
              <h3>{place.name}</h3>
              <p>
                {place.distance} · {place.status} · {place.capacity}
              </p>
              <small>{place.address}</small>
            </div>

            <span className="arrow">›</span>
          </button>
        ))}

      </div>
    </>
  );
}


/* PLACE DETAIL */

function PlaceDetail({ place, setScreen }) {
  return (
    <>
      <BackTitle
        title="Safe place"
        onBack={() => setScreen("places")}
      />

      <section className="place-hero">

        <div className="large-icon">🏠</div>

        <h1>{place.name}</h1>

        <div className="open-badge">● {place.status}</div>

        <p>{place.address}</p>

      </section>


      <div className="info-grid">

        <div className="info-box">
          <strong>{place.distance}</strong>
          <span>Distance</span>
        </div>

        <div className="info-box">
          <strong>{place.capacity}</strong>
          <span>Capacity</span>
        </div>

      </div>


      <section className="card">

        <h3>Offline route available</h3>

        <p>
          GPS-only navigation can continue even when mobile internet
          is unavailable.
        </p>

        <button
          className="btn btn-primary card-action"
          onClick={() => setScreen("navigation")}
        >
          🧭 Start offline navigation
        </button>

      </section>

    </>
  );
}


/* NAVIGATION */

function Navigation({ place, setScreen }) {
  return (
    <>
      <BackTitle
        title="Offline navigation"
        onBack={() => setScreen("place")}
      />

      <section className="navigation-card">

        <div className="gps-status">
          ● GPS ACTIVE · INTERNET NOT REQUIRED
        </div>

        <div className="route-map">

          <div className="route-line"></div>

          <div className="route-start">●</div>

          <div className="route-end">🏠</div>

        </div>

        <div className="eta">
          <strong>10 min</strong>
          <span>Approx. arrival</span>
        </div>

        <h2>{place.name}</h2>

        <p>Follow the saved route to the safe place.</p>

        <button
          className="btn btn-safe card-action"
          onClick={() => setScreen("places")}
        >
          ✓ I have arrived safely
        </button>

      </section>
    </>
  );
}


/* SAFETY GUIDE */

function SafetyGuide({
  hazard,
  setHazard,
  section,
  setSection
}) {
  const content = guides[hazard];

  return (
    <>
      <BackTitle title="Safety guide" />

      <div className="page-intro">
        Simple actions to follow during an emergency.
      </div>


      <div className="hazard-tabs">

        {Object.keys(guides).map((item) => (
          <button
            key={item}
            className={hazard === item ? "selected" : ""}
            onClick={() => setHazard(item)}
          >
            {item}
          </button>
        ))}

      </div>


      <div className="guide-tabs">

        {["before", "during", "after"].map((item) => (
          <button
            key={item}
            className={section === item ? "selected" : ""}
            onClick={() => setSection(item)}
          >
            {item.toUpperCase()}
          </button>
        ))}

      </div>


      <section className="instruction-card">

        <h2>
          {section === "before"
            ? "Before"
            : section === "during"
              ? "During"
              : "After"}{" "}
          {hazard}
        </h2>

        <div className="steps">

          {content[section].map((item, index) => (
            <div className="step" key={item}>

              <div className="step-number">
                {index + 1}
              </div>

              <p>{item}</p>

            </div>
          ))}

        </div>

      </section>
    </>
  );
}


/* SOS */

function SOS({ safe, setSafe, sent, setSent }) {
  return (
    <>
      <BackTitle title="Emergency SOS" />

      <section className="sos-card">

        {!sent ? (
          <>
            <div className="sos-icon">🆘</div>

            <h1>Do you need help?</h1>

            <p>
              Your location and emergency status can be shared
              with the RESQ network.
            </p>

            <button
              className="btn btn-safe card-action"
              onClick={() => setSafe(true)}
            >
              ✓ I'm Safe
            </button>

            <button
              className="btn btn-danger card-action"
              onClick={() => setSent(true)}
            >
              🆘 Need Help
            </button>

          </>
        ) : (
          <>
            <div className="success-icon">✓</div>

            <h1>Help request queued</h1>

            <p>
              Your SOS is saved locally and will be forwarded when
              a connection becomes available.
            </p>

            <div className="mesh-status">
              📡 Looking for nearby RESQ devices
            </div>

          </>
        )}

      </section>


      <section className="card">

        <h3>Network status</h3>

        <p>
          Internet: Available
        </p>

        <p>
          Nearby relay: Searching
        </p>

        <p>
          Local SOS storage: Ready
        </p>

      </section>

    </>
  );
}


/* SETTINGS */

function Settings({
  emergencyMode,
  setEmergencyMode,
  largeText,
  setLargeText,
  highContrast,
  setHighContrast
}) {
  return (
    <>
      <BackTitle title="Settings" />

      <section className="settings-section">

        <h2>Emergency mode</h2>

        <SettingRow
          title="Battery saver"
          description="Dark interface with reduced visual activity."
          value={emergencyMode}
          onChange={() => setEmergencyMode(!emergencyMode)}
        />

      </section>


      <section className="settings-section">

        <h2>Accessibility</h2>

        <SettingRow
          title="Large text"
          description="Increase text size throughout the app."
          value={largeText}
          onChange={() => setLargeText(!largeText)}
        />

        <SettingRow
          title="High contrast"
          description="Increase contrast for difficult visibility conditions."
          value={highContrast}
          onChange={() => setHighContrast(!highContrast)}
        />

      </section>


      <section className="settings-section">

        <h2>Language</h2>

        <div className="language-grid">

          <button className="language selected">English</button>
          <button className="language">हिन्दी</button>
          <button className="language">मराठी</button>

        </div>

      </section>


      <section className="settings-section">

        <h2>Offline data</h2>

        <div className="offline-box">
          ✓ Safety guides saved
          <br />
          ✓ Safe places saved
          <br />
          ✓ Latest alerts cached
        </div>

      </section>
    </>
  );
}


/* SETTINGS ROW */

function SettingRow({
  title,
  description,
  value,
  onChange
}) {
  return (
    <div className="setting-row">

      <div>
        <strong>{title}</strong>
        <p>{description}</p>
      </div>

      <button
        className={`switch ${value ? "on" : ""}`}
        onClick={onChange}
        aria-label={title}
      >
        <span></span>
      </button>

    </div>
  );
}


/* BACK TITLE */

function BackTitle({ title, onBack }) {
  return (
    <div className="back-title">

      {onBack && (
        <button
          className="back-btn"
          onClick={onBack}
        >
          ←
        </button>
      )}

      <h1>{title}</h1>

    </div>
  );
}

export default App;