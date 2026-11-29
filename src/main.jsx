

import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, Trophy, Radio, CalendarDays, BarChart3, Search,
  Sun, Moon, Menu, X, Star, ChevronRight, Play, Crown,
  Bell, Globe2, Target, TrendingUp, Zap, LogOut, User
} from "lucide-react";
import { supabase } from "./supabase";
import "./style.css";

const sports = [
  "All Sports", "Football", "Basketball", "Tennis", "Cricket",
  "Baseball", "American Football", "Rugby", "Ice Hockey", "Volleyball"
];

const matches = [
  { id: 1, sport: "Football", league: "Premier League", home: "Arsenal", away: "Chelsea", h: 2, a: 1, time: "DEMO · 67'", live: true, color: "#e85b62" },
  { id: 2, sport: "Football", league: "La Liga", home: "Barcelona", away: "Real Madrid", h: 0, a: 0, time: "DEMO · 20:00", live: false, color: "#4779ef" },
  { id: 3, sport: "Basketball", league: "NBA", home: "Lakers", away: "Warriors", h: 86, a: 82, time: "DEMO · Q3", live: true, color: "#e99b42" },
  { id: 4, sport: "Tennis", league: "ATP Tour", home: "Player A", away: "Player B", h: "1", a: "0", time: "DEMO · SET 2", live: true, color: "#54b98b" },
  { id: 5, sport: "Cricket", league: "International", home: "India", away: "Australia", h: "145/4", a: "—", time: "DEMO · 28 ov", live: true, color: "#4b8bd8" }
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

  const [session, setSession] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (mounted && !error) setSession(data.session);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        if (mounted) setSession(newSession);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const filtered = matches.filter(match =>
    (sport === "All Sports" || match.sport === sport) &&
    `${match.home} ${match.away} ${match.league}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function toggleFavorite(id) {
    setFavorites(old =>
      old.includes(id) ? old.filter(x => x !== id) : [...old, id]
    );
  }

  function openAuth(mode = "login") {
    setAuthMode(mode);
    setAuthMessage("");
    setAuthError("");
    setAuthOpen(true);
  }

  async function handleAuth(event) {
    event.preventDefault();
    setAuthLoading(true);
    setAuthMessage("");
    setAuthError("");

    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() }
          }
        });

        if (error) throw error;

        if (data.session) {
          setAuthMessage("Your account has been created successfully.");
        } else {
          setAuthMessage(
            "Registration received. Check your email for the verification link before signing in."
          );
        }
      } else if (authMode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;

        setAuthMessage("You are signed in successfully.");
        setAuthOpen(false);
        setPassword("");
      } else if (authMode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: window.location.origin }
        );

        if (error) throw error;

        setAuthMessage("If an account exists for this email, a password recovery link has been sent.");
      }
    } catch (error) {
      setAuthError(error.message || "Something went wrong. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    setSession(null);
    setAuthMessage("You have signed out.");
  }

  return (
    <div className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <a className="brand" href="#home" onClick={() => setActiveNav("Home")}>
          <span className="brand-icon"><Activity size={23} /></span>
          <span>MATCH<span className="brand-blue">INTEL</span><small>SPORTS INTELLIGENCE</small></span>
        </a>

        <nav className={menuOpen ? "nav open" : "nav"}>
          {navItems.map(([name, Icon]) => (
            <button
              key={name}
              className={activeNav === name ? "nav-link active" : "nav-link"}
              onClick={() => {
                setActiveNav(name);
                setMenuOpen(false);
              }}
            >
              <Icon size={16} />{name}
            </button>
          ))}
        </nav>

        <div className="top-actions">
          <button className="icon-button" aria-label="Toggle theme" onClick={() => setDark(!dark)}>
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>

          {session ? (
            <>
              <span style={{ fontSize: 12, maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis" }}>
                <User size={14} style={{ verticalAlign: "middle" }} /> {session.user.email}
              </span>
              <button className="sign-in" onClick={handleSignOut}>
                <LogOut size={15} /> Sign out
              </button>
            </>
          ) : (
            <button className="sign-in" onClick={() => openAuth("login")}>
              Sign in
            </button>
          )}

          <button className="mobile-menu icon-button" onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {authOpen && (
        <div
          onClick={() => setAuthOpen(false)}
          style={{
            position: "fixed", inset: 0, zIndex: 1000,
            background: "rgba(0,0,0,.75)", display: "grid",
            placeItems: "center", padding: 18
          }}
        >
          <div
            onClick={event => event.stopPropagation()}
            style={{
              width: "100%", maxWidth: 430, padding: 25,
              borderRadius: 18, background: dark ? "#101e32" : "#fff",
              color: dark ? "#fff" : "#172033",
              border: "1px solid #34445c"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0 }}>
                {authMode === "signup" ? "Create your account" :
                  authMode === "reset" ? "Reset your password" : "Welcome back"}
              </h2>
              <button className="icon-button" onClick={() => setAuthOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <p style={{ opacity: .75, lineHeight: 1.6 }}>
              {authMode === "signup"
                ? "Join MATCHINTEL and personalise your sports experience."
                : authMode === "reset"
                  ? "Enter your email to receive a password recovery link."
                  : "Sign in to access your MATCHINTEL account."}
            </p>

            <form onSubmit={handleAuth}>
              {authMode === "signup" && (
                <input
                  required
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  style={authInputStyle}
                />
              )}

              <input
                required
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                style={authInputStyle}
              />

              {authMode !== "reset" && (
                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Password (at least 8 characters)"
                  autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                  style={authInputStyle}
                />
              )}

              {authError && (
                <p role="alert" style={{ color: "#ff7777", fontSize: 13 }}>{authError}</p>
              )}

              {authMessage && (
                <p role="status" style={{ color: "#40c98a", fontSize: 13 }}>{authMessage}</p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="primary-button"
                style={{ width: "100%", justifyContent: "center", marginTop: 12 }}
              >
                {authLoading ? "Please wait..." :
                  authMode === "signup" ? "Create account" :
                    authMode === "reset" ? "Send recovery link" : "Sign in"}
              </button>
            </form>

            <div style={{ display: "grid", gap: 10, marginTop: 18, fontSize: 13 }}>
              {authMode === "login" && (
                <>
                  <button style={authLinkStyle} onClick={() => openAuth("signup")}>
                    Don't have an account? Create one
                  </button>
                  <button style={authLinkStyle} onClick={() => openAuth("reset")}>
                    Forgot your password?
                  </button>
                </>
              )}

              {authMode === "signup" && (
                <button style={authLinkStyle} onClick={() => openAuth("login")}>
                  Already registered? Sign in
                </button>
              )}

              {authMode === "reset" && (
                <button style={authLinkStyle} onClick={() => openAuth("login")}>
                  Return to sign in
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="pulse"></span> THE WORLD OF SPORTS, IN ONE PLACE</div>
            <h1>See the game.<br /><span>Understand</span> the game.</h1>
            <p>Global sports coverage, live match centres, powerful statistics and data-driven predictions — all in one place.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={() => setActiveNav("Live Scores")}>
                Explore live scores <ChevronRight size={18} />
              </button>
              <button className="secondary-button" onClick={() => setActiveNav("Predictions")}>
                Explore predictions
              </button>
            </div>
            <div className="hero-trust">
              <span><Activity size={15} /> Multi-sport coverage</span>
              <span><Globe2 size={15} /> Worldwide competitions</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="orbit orbit-one"></div>
            <div className="orbit orbit-two"></div>
            <div className="hero-ball">⚽</div>
            <div className="floating-card card-one"><Radio size={16} /> LIVE MATCH CENTRE <b>Explore</b></div>
            <div className="floating-card card-two"><BarChart3 size={17} /> SPORTS ANALYTICS <b>Data-led</b></div>
            <div className="hero-stat"><strong>GLOBAL</strong><span>SPORTS COVERAGE</span></div>
          </div>
        </section>

        <section className="ticker">
          <span className="ticker-label"><Zap size={15} /> MATCHINTEL UPDATE</span>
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
              <button
                key={name}
                className={sport === name ? "sport-card selected" : "sport-card"}
                onClick={() => setSport(name)}
              >
                <span>{emoji}</span><b>{name}</b><ChevronRight size={15} />
              </button>
            ))}
          </div>
        </section>

        <section className="section" id="live">
          <div className="section-heading">
            <div><div className="eyebrow">MATCH CENTRE</div><h2><span className="live-dot"></span> Live scores & fixtures</h2></div>
            <button className="text-button" onClick={() => setShowAll(!showAll)}>
              {showAll ? "Show less" : "View all"} <ChevronRight size={16} />
            </button>
          </div>
          <div className="match-toolbar">
            <div className="sport-tabs">
              {sports.map(s => (
                <button key={s} className={sport === s ? "tab active" : "tab"} onClick={() => setSport(s)}>
                  {s}
                </button>
              ))}
            </div>
            <label className="search-box">
              <Search size={17} />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search teams or leagues..." />
            </label>
          </div>
          <div className="match-grid">
            {(showAll ? filtered : filtered.slice(0, 4)).map(match => (
              <article className="match-card" key={match.id}>
                <div className="match-card-top">
                  <span>{match.league}</span>
                  <button className="star-button" onClick={() => toggleFavorite(match.id)}>
                    <Star size={17} fill={favorites.includes(match.id) ? "#f4bd55" : "none"} color={favorites.includes(match.id) ? "#f4bd55" : "currentColor"} />
                  </button>
                </div>
                <div className="teams">
                  <div className="team"><span className="team-mark" style={{ background: match.color }}>{match.home.slice(0, 1)}</span><b>{match.home}</b></div>
                  <div className="score"><strong>{match.h} : {match.a}</strong><span className={match.live ? "match-live" : "match-time"}>{match.time}</span></div>
                  <div className="team"><span className="team-mark away">{match.away.slice(0, 1)}</span><b>{match.away}</b></div>
                </div>
                <div className="match-card-bottom">
                  <span>{match.sport}</span>
                  <button onClick={() => setActiveNav("Live Scores")}>Match centre <ChevronRight size={14} /></button>
                </div>
              </article>
            ))}
            {filtered.length === 0 && <p className="muted">No sample matches match your search. Try another sport or team.</p>}
          </div>
          <p className="demo-note">Illustrative sample match data — these are not live scores. Real sports data integration is still required.</p>
        </section>

        <section className="feature-grid section">
          <article className="feature-card stream-feature">
            <div className="feature-icon"><Radio size={22} /></div>
            <span className="eyebrow">WATCH THE ACTION</span>
            <h2>Livestream centre</h2>
            <p>Find official broadcaster links and authorised embedded streams whenever a match is available to watch.</p>
            <button className="primary-button" onClick={() => setActiveNav("Livestream")}>
              Explore livestreams <Play size={16} />
            </button>
            <div className="stream-visual"><div className="play-circle"><Play fill="currentColor" /></div><span>AUTHORISED STREAMS</span></div>
          </article>
          <article className="feature-card prediction-feature">
            <div className="feature-icon"><Target size={22} /></div>
            <span className="eyebrow">DATA-DRIVEN INSIGHTS</span>
            <h2>Prediction centre</h2>
            <p>Explore match outcomes, goals, shots, offsides, corners, cards and other markets where reliable data is available.</p>
            <button className="secondary-button" onClick={() => setActiveNav("Predictions")}>
              Explore predictions <ChevronRight size={16} />
            </button>
            <div className="prediction-visual"><TrendingUp size={48} /><span>STATISTICS · PROBABILITIES · ANALYSIS</span></div>
          </article>
        </section>

        <section className="section premium-banner">
          <div className="premium-symbol"><Crown size={35} /></div>
          <div className="premium-copy">
            <div className="eyebrow">GO BEYOND THE SCORE</div>
            <h2>Unlock MATCHINTEL Premium</h2>
            <p>Advanced analysis, rare prediction markets, personalised alerts and the 60-day rollover tracking challenge.</p>
          </div>
          <div className="premium-price">
            <strong>$9.99</strong><span>per month · proposed</span>
            <button className="primary-button" onClick={() => setActiveNav("Premium")}>Discover Premium <ChevronRight size={16} /></button>
          </div>
        </section>

        <section className="section bottom-grid">
          <div className="bottom-card"><CalendarDays /><h3>Global fixtures</h3><p>Explore upcoming matches and competitions across the sports world.</p></div>
          <div className="bottom-card"><Trophy /><h3>Results & standings</h3><p>Follow completed matches, league tables and tournament progress.</p></div>
          <div className="bottom-card"><Bell /><h3>Your sports alerts</h3><p>Save teams and matches, then receive personalised notifications after accounts are connected.</p></div>
        </section>
      </main>

      <footer className="footer">
        <a className="brand" href="#home">
          <span className="brand-icon"><Activity size={21} /></span>
          <span>MATCH<span className="brand-blue">INTEL</span><small>SPORTS INTELLIGENCE</small></span>
        </a>
        <p>Sports Intelligence • Statistics • Predictions</p>
        <span>© 2026 MATCHINTEL. All rights reserved.</span>
      </footer>
    </div>
  );
}

const authInputStyle = {
  width: "100%", boxSizing: "border-box", padding: "14px",
  marginTop: 12, borderRadius: 9, border: "1px solid #53647b",
  background: "#091629", color: "#fff", fontSize: 15
};

const authLinkStyle = {
  border: 0, background: "transparent", color: "#6ba4ff",
  cursor: "pointer", textAlign: "left", padding: 3, fontSize: 13
};

createRoot(document.getElementById("root")).render(<App />);

