
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, Trophy, Radio, CalendarDays, BarChart3, Search,
  Sun, Moon, Menu, X, Star, ChevronRight, Play, Crown,
  Bell, Globe2, Target, Clock3, TrendingUp, Zap
} from "lucide-react";
import "./style.css";

const sports = ["All Sports", "Football", "Basketball", "Tennis", "Cricket", "Baseball", "Rugby", "Hockey", "Volleyball"];

const matches = [
  { id: 1, sport: "Football", league: "Premier League", home: "Arsenal", away: "Chelsea", h: 2, a: 1, time: "LIVE · 67'", live: true, color: "#e85b62" },
  { id: 2, sport: "Football", league: "La Liga", home: "Barcelona", away: "Real Madrid", h: 0, a: 0, time: "20:00", live: false, color: "#4779ef" },
  { id: 3, sport: "Basketball", league: "NBA", home: "Lakers", away: "Warriors", h: 86, a: 82, time: "LIVE · Q3", live: true, color: "#e99b42" },
  { id: 4, sport: "Tennis", league: "ATP Tour", home: "Player A", away: "Player B", h: "1", a: "0", time: "LIVE · SET 2", live: true, color: "#54b98b" },
  { id: 5, sport: "Cricket", league: "International", home: "India", away: "Australia", h: "145/4", a: "—", time: "LIVE · 28 ov", live: true, color: "#4b8bd8" }
];

const navItems = [
  ["Home", Activity], ["Live Scores", Radio], ["Livestream", Play],
  ["Fixtures", CalendarDays], ["Results", Trophy],
  ["Predictions", Target], ["News", Globe2], ["Premium", Crown]
];

function App() {
  const [dark, setDark] = useState(true);
  const [sport, setSport] = useState("All Sports");
  const [activeNav, setActiveNav] = useState("Home");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [showAll, setShowAll] = useState(false);

  const filtered = matches.filter(m =>
    (sport === "All Sports" || m.sport === sport) &&
    `${m.home} ${m.away} ${m.league}`.toLowerCase().includes(search.toLowerCase())
  );

  function toggleFavorite(id) {
    setFavorites(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);
  }

  return (
    <div className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <a className="brand" href="#home" onClick={() => setActiveNav("Home")}>
          <span className="brand-icon"><Activity size={23}/></span>
          <span>MATCH<span className="brand-blue">INTEL</span><small>SPORTS INTELLIGENCE</small></span>
        </a>

        <nav className={menuOpen ? "nav open" : "nav"}>
          {navItems.map(([name, Icon]) => (
            <button key={name} className={activeNav === name ? "nav-link active" : "nav-link"}
              onClick={() => { setActiveNav(name); setMenuOpen(false); }}>
              <Icon size={16}/>{name}
            </button>
          ))}
        </nav>

        <div className="top-actions">
          <button className="icon-button" aria-label="Toggle theme" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={19}/> : <Moon size={19}/>}
          </button>
          <button className="sign-in" onClick={() => alert("Account registration will be connected in a later stage.")}>Sign in</button>
          <button className="mobile-menu icon-button" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X/> : <Menu/>}
          </button>
        </div>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="pulse"></span> THE WORLD OF SPORTS, IN ONE PLACE</div>
            <h1>See the game.<br/><span>Understand</span> the game.</h1>
            <p>Global sports coverage, live match centres, powerful statistics and data-driven predictions — all in one place.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => setActiveNav("Live Scores")}>Explore live scores <ChevronRight size={18}/></button>
              <button className="secondary-button" onClick={() => setActiveNav("Predictions")}>Explore predictions</button>
            </div>
            <div className="hero-trust">
              <span><Activity size={15}/> Multi-sport coverage</span>
              <span><Globe2 size={15}/> Worldwide competitions</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="orbit orbit-one"></div>
            <div className="orbit orbit-two"></div>
            <div className="hero-ball">⚽</div>
            <div className="floating-card card-one"><Radio size={16}/> LIVE MATCH CENTRE <b>Explore</b></div>
            <div className="floating-card card-two"><BarChart3 size={17}/> SPORTS ANALYTICS <b>Data-led</b></div>
            <div className="hero-stat"><strong>GLOBAL</strong><span>SPORTS COVERAGE</span></div>
          </div>
        </section>

        <section className="ticker">
          <span className="ticker-label"><Zap size={15}/> MATCHINTEL UPDATE</span>
          <span>Explore global sports • Follow your favourite teams • Discover match statistics and analysis</span>
        </section>

        <section className="section">
          <div className="section-heading">
            <div><div className="eyebrow">YOUR SPORTS CENTRE</div><h2>Explore sports</h2></div>
            <span className="muted">Choose a sport to explore</span>
          </div>
          <div className="sports-grid">
            {[
              ["⚽", "Football"], ["🏀", "Basketball"], ["🎾", "Tennis"],
              ["🏏", "Cricket"], ["⚾", "Baseball"], ["🏈", "American Football"],
              ["🏉", "Rugby"], ["🏒", "Ice Hockey"], ["🏐", "Volleyball"]
            ].map(([emoji, name]) => (
              <button key={name} className={sport === name ? "sport-card selected" : "sport-card"}
                onClick={() => setSport(name === "American Football" ? "All Sports" : name)}>
                <span>{emoji}</span><b>{name}</b><ChevronRight size={15}/>
              </button>
            ))}
          </div>
        </section>

        <section className="section" id="live">
          <div className="section-heading">
            <div><div className="eyebrow">MATCH CENTRE</div><h2><span className="live-dot"></span> Live scores & fixtures</h2></div>
            <button className="text-button" onClick={() => setShowAll(!showAll)}>{showAll ? "Show less" : "View all"} <ChevronRight size={16}/></button>
          </div>
          <div className="match-toolbar">
            <div className="sport-tabs">
              {sports.map(s => <button key={s} className={sport === s ? "tab active" : "tab"} onClick={() => setSport(s)}>{s}</button>)}
            </div>
            <label className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search teams or leagues..."/></label>
          </div>
          <div className="match-grid">
            {(showAll ? filtered : filtered.slice(0, 4)).map(match => (
              <article className="match-card" key={match.id}>
                <div className="match-card-top"><span>{match.league}</span><button className="star-button" onClick={() => toggleFavorite(match.id)}><Star size={17} fill={favorites.includes(match.id) ? "#f4bd55" : "none"} color={favorites.includes(match.id) ? "#f4bd55" : "currentColor"}/></button></div>
                <div className="teams">
                  <div className="team"><span className="team-mark" style={{background: match.color}}>{match.home.slice(0,1)}</span><b>{match.home}</b></div>
                  <div className="score"><strong>{match.h} : {match.a}</strong><span className={match.live ? "match-live" : "match-time"}>{match.time}</span></div>
                  <div className="team"><span className="team-mark away">{match.away.slice(0,1)}</span><b>{match.away}</b></div>
                </div>
                <div className="match-card-bottom"><span>{match.sport}</span><button onClick={() => setActiveNav("Live Scores")}>Match centre <ChevronRight size={14}/></button></div>
              </article>
            ))}
            {filtered.length === 0 && <p className="muted">No sample matches match your search. Try another sport or team.</p>}
          </div>
          <p className="demo-note">Illustrative sample match data — live data integration is planned for a later stage.</p>
        </section>

        <section className="feature-grid section">
          <article className="feature-card stream-feature">
            <div className="feature-icon"><Radio size={22}/></div>
            <span className="eyebrow">WATCH THE ACTION</span>
            <h2>Livestream centre</h2>
            <p>Find official broadcaster links and authorised embedded streams whenever a match is available to watch.</p>
            <button className="primary-button" onClick={() => setActiveNav("Livestream")}>Explore livestreams <Play size={16}/></button>
            <div className="stream-visual"><div className="play-circle"><Play fill="currentColor"/></div><span>AUTHORISED STREAMS</span></div>
          </article>
          <article className="feature-card prediction-feature">
            <div className="feature-icon"><Target size={22}/></div>
            <span className="eyebrow">DATA-DRIVEN INSIGHTS</span>
            <h2>Prediction centre</h2>
            <p>Explore match outcomes, goals, shots, offsides, corners, cards and other markets where reliable data is available.</p>
            <button className="secondary-button" onClick={() => setActiveNav("Predictions")}>Explore predictions <ChevronRight size={16}/></button>
            <div className="prediction-visual"><TrendingUp size={48}/><span>STATISTICS · PROBABILITIES · ANALYSIS</span></div>
          </article>
        </section>

        <section className="section premium-banner">
          <div className="premium-symbol"><Crown size={35}/></div>
          <div className="premium-copy"><div className="eyebrow">GO BEYOND THE SCORE</div><h2>Unlock MATCHINTEL Premium</h2><p>Advanced analysis, rare prediction markets, personalised alerts and the 60-day rollover tracking challenge.</p></div>
          <div className="premium-price"><strong>$9.99</strong><span>per month · proposed</span><button className="primary-button" onClick={() => setActiveNav("Premium")}>Discover Premium <ChevronRight size={16}/></button></div>
        </section>

        <section className="section bottom-grid">
          <div className="bottom-card"><CalendarDays/><h3>Global fixtures</h3><p>Explore upcoming matches and competitions across the sports world.</p></div>
          <div className="bottom-card"><Trophy/><h3>Results & standings</h3><p>Follow completed matches, league tables and tournament progress.</p></div>
          <div className="bottom-card"><Bell/><h3>Your sports alerts</h3><p>Save teams and matches, then receive personalised notifications after accounts are connected.</p></div>
        </section>
      </main>

      <footer className="footer">
        <a className="brand" href="#home"><span className="brand-icon"><Activity size={21}/></span><span>MATCH<span className="brand-blue">INTEL</span><small>SPORTS INTELLIGENCE</small></span></a>
        <p>Sports Intelligence • Statistics • Predictions</p>
        <span>© 2026 MATCHINTEL. All rights reserved.</span>
      </footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App/>);
