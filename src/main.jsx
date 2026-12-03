import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity, Trophy, Radio, CalendarDays, BarChart3, Search, Sun, Moon,
  Menu, X, Star, ChevronRight, Play, Crown, Bell, Globe2, Target,
  TrendingUp, Zap, LogOut, User, ShieldCheck, Clock3, Plus, Minus
} from "lucide-react";
import { supabase } from "./supabase";
import "./style.css";

const sports = [
  ["⚽", "Football"], ["🏀", "Basketball"], ["🎾", "Tennis"], ["🏏", "Cricket"],
  ["⚾", "Baseball"], ["🏈", "American Football"], ["🏉", "Rugby"],
  ["🏒", "Ice Hockey"], ["🏐", "Volleyball"], ["⛳", "Golf"],
  ["🥊", "Boxing"], ["🥋", "MMA"], ["🏓", "Table Tennis"],
  ["🏸", "Badminton"], ["🏃", "Athletics"], ["🏎️", "Motorsport"]
];

const demoMatches = [
  { id: "demo-1", sport: "Football", league: "Premier League", home: "Arsenal", away: "Chelsea", score: "2 : 1", status: "67'", live: true },
  { id: "demo-2", sport: "Football", league: "La Liga", home: "Barcelona", away: "Real Madrid", score: "0 : 0", status: "20:00", live: false },
  { id: "demo-3", sport: "Basketball", league: "NBA", home: "Lakers", away: "Warriors", score: "86 : 82", status: "Q3", live: true },
  { id: "demo-4", sport: "Tennis", league: "ATP Tour", home: "Player A", away: "Player B", score: "1 : 0", status: "Set 2", live: true },
  { id: "demo-5", sport: "Cricket", league: "International", home: "India", away: "Australia", score: "145/4", status: "28 ov", live: true }
];

const navItems = [
  ["Home", Activity], ["Live Scores", Radio], ["Fixtures", CalendarDays],
  ["Results", Trophy], ["Standings", BarChart3], ["Livestream", Play], ["Predictions", Target],
  ["Rollover Challenge", TrendingUp], ["Premium", Crown]
];

function App() {
  const [dark, setDark] = useState(true);
  const [sport, setSport] = useState("All Sports");
  const [activeNav, setActiveNav] = useState("Home");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [favorites, setFavorites] = useState([]);
  const [session, setSession] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [rollover, setRollover] = useState([]);
  const [rollDate, setRollDate] = useState("");
  const [rollStake, setRollStake] = useState("1000");
  const [rollOdds, setRollOdds] = useState("1.50");
  const [rollResult, setRollResult] = useState("pending");
  const [rollSelection, setRollSelection] = useState("");
  const [rolloverChallengeId, setRolloverChallengeId] = useState(null);
  const [rolloverLoading, setRolloverLoading] = useState(false);
  const [rolloverError, setRolloverError] = useState("");
  const [apiMatches, setApiMatches] = useState([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiError, setApiError] = useState("");
  const [apiNotice, setApiNotice] = useState("");
  const [liveGroupBy, setLiveGroupBy] = useState("country");
  const [clockNow, setClockNow] = useState(Date.now());
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [matchDetails, setMatchDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [standingsLeague, setStandingsLeague] = useState("39");
  const [standingsSeason, setStandingsSeason] = useState(String(new Date().getFullYear()));
  const [standingsData, setStandingsData] = useState(null);
  const [standingsLoading, setStandingsLoading] = useState(false);
  const [standingsError, setStandingsError] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (mounted && !error) setSession(data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      if (mounted) setSession(next);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const filteredMatches = useMemo(() => apiMatches.filter(match =>
    (sport === "All Sports" || match.sport === sport) &&
    `${match.home} ${match.away} ${match.league} ${match.country}`.toLowerCase().includes(search.toLowerCase())
  ), [apiMatches, sport, search]);

  function getLiveClock(match) {
    if (!match.live || typeof match.elapsedBase !== "number") return match.status;
    const minutesPassed = Math.floor((clockNow - match.receivedAt) / 60000);
    return `${match.elapsedBase + minutesPassed}'`;
  }

  function getKickoffCountdown(match) {
    if (!match.kickoffTimestamp || match.kickoffTimestamp <= clockNow) return "";
    const totalMinutes = Math.floor((match.kickoffTimestamp - clockNow) / 60000);
    const days = Math.floor(totalMinutes / 1440);
    const hours = Math.floor((totalMinutes % 1440) / 60);
    const minutes = totalMinutes % 60;
    if (days > 0) return `${days}d ${hours}h to kick-off`;
    if (hours > 0) return `${hours}h ${minutes}m to kick-off`;
    return `${minutes}m to kick-off`;
  }

  const groupedMatches = useMemo(() => {
    const groups = new Map();
    for (const match of filteredMatches) {
      const label = liveGroupBy === "date" ? match.kickoffDateKey
        : liveGroupBy === "country-league" ? `${match.country || "Other countries"} · ${match.league || "Other competitions"}`
        : liveGroupBy === "league" ? (match.league || "Other competitions")
        : liveGroupBy === "time" ? (match.kickoffTime || "Time unavailable")
        : (match.country || "Other countries");
      if (!groups.has(label)) groups.set(label, []);
      groups.get(label).push(match);
    }
    return [...groups.entries()].map(([label, matches]) => [label, matches.sort((a, b) => (a.kickoffTimestamp || 0) - (b.kickoffTimestamp || 0))]).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredMatches, liveGroupBy]);

  useEffect(() => {
    let active = true;
    async function loadSportsMatches() {
      if (!["Live Scores", "Fixtures", "Results"].includes(activeNav)) return;
      if (activeNav === "Fixtures") setLiveGroupBy("date");
      setApiLoading(true);
      setApiError("");
      setApiNotice("");
      try {
        const params = new URLSearchParams();
        if (activeNav === "Live Scores") {
          params.set("mode", "live");
        } else if (activeNav === "Fixtures") {
          const today = new Date();
          const lastDay = new Date(today);
          lastDay.setDate(lastDay.getDate() + 2);
          const formatDate = date => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, "0");
            const day = String(date.getDate()).padStart(2, "0");
            return `${year}-${month}-${day}`;
          };
          params.set("mode", "upcoming");
          params.set("from", formatDate(today));
          params.set("to", formatDate(lastDay));
        } else {
          params.set("mode", "date");
          params.set("date", new Date().toISOString().slice(0, 10));
        }
        const response = await fetch(`/api/football?${params.toString()}`);
        const payload = await response.json();
        if (!response.ok) {
          const providerDetail = payload.details
            ? (typeof payload.details === "string" ? payload.details : JSON.stringify(payload.details))
            : "";
          throw new Error([payload.error || "Sports data request failed.", providerDetail].filter(Boolean).join(" — "));
        }
        const mapped = (payload.response || []).map(item => {
          const kickoff = item.fixture?.date ? new Date(item.fixture.date) : null;
          const kickoffDateKey = kickoff && !Number.isNaN(kickoff.getTime())
            ? new Intl.DateTimeFormat("en-CA", {timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).format(kickoff)
            : "Date unavailable";
          const kickoffDateLabel = kickoff && !Number.isNaN(kickoff.getTime())
            ? new Intl.DateTimeFormat("en-NG", {timeZone:"Africa/Lagos",weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(kickoff)
            : "Date unavailable";
          return ({
          id: String(item.fixture.id),
          sport: "Football",
          league: item.league?.name || "Football",
          country: item.league?.country || "International",
          kickoffDateKey,
          kickoffDateLabel,
          kickoffTimestamp: kickoff ? kickoff.getTime() : null,
          kickoffTime: kickoff ? new Intl.DateTimeFormat("en-NG", {timeZone:"Africa/Lagos",hour:"2-digit",minute:"2-digit",hour12:true}).format(kickoff) : "Time unavailable",
          homeLogo: item.teams?.home?.logo || "",
          awayLogo: item.teams?.away?.logo || "",
          venue: item.fixture?.venue?.name || "",
          city: item.fixture?.venue?.city || "",
          referee: item.fixture?.referee || "",
          round: item.league?.round || "",
          season: item.league?.season || null,
          statusLong: item.fixture?.status?.long || "",
          home: item.teams?.home?.name || "Home",
          away: item.teams?.away?.name || "Away",
          homeTeamId: item.teams?.home?.id ?? null,
          awayTeamId: item.teams?.away?.id ?? null,
          score: `${item.goals?.home ?? "-"} : ${item.goals?.away ?? "-"}`,
          elapsedBase: item.fixture?.status?.elapsed ?? null,
          statusShort: item.fixture?.status?.short || "",
          receivedAt: Date.now(),
          status: item.fixture?.status?.short || new Date(item.fixture?.date).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}),
          live: ["1H","2H","ET","LIVE"].includes(item.fixture?.status?.short)
        });
        });
        const visibleMatches = activeNav === "Fixtures"
          ? mapped.filter(match => ["NS", "TBD"].includes(match.statusShort))
          : activeNav === "Results"
            ? mapped.filter(match => ["FT", "AET", "PEN", "AWD", "WO"].includes(match.statusShort))
            : mapped;
        if (active) {
          setApiMatches(visibleMatches);
          if (visibleMatches.length === 0) setApiNotice("No football matches were returned for this view. This may be normal for the selected date or your API plan.");
        }
      } catch (error) {
        if (active) {
          setApiMatches([]);
          setApiError(error.message || "Could not load sports data.");
        }
      } finally {
        if (active) setApiLoading(false);
      }
    }
    loadSportsMatches();

    // Refresh live scores automatically while the Live Scores page is open.
    const refreshTimer = activeNav === "Live Scores"
      ? window.setInterval(loadSportsMatches, 15 * 60 * 1000)
      : null;

    return () => {
      active = false;
      if (refreshTimer) window.clearInterval(refreshTimer);
    };
  }, [activeNav]);


  useEffect(() => {
    let active = true;
    async function loadRollover() {
      if (!session?.user?.id) {
        setRollover([]);
        setRolloverChallengeId(null);
        return;
      }
      setRolloverLoading(true);
      setRolloverError("");
      const { data: challenges, error: challengeError } = await supabase
        .from("rollover_challenges")
        .select("id, start_date, duration_days, status")
        .eq("user_id", session.user.id)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1);
      if (challengeError) {
        if (active) { setRolloverError(challengeError.message); setRolloverLoading(false); }
        return;
      }
      const challenge = challenges?.[0];
      if (!challenge) {
        if (active) { setRollover([]); setRolloverChallengeId(null); setRolloverLoading(false); }
        return;
      }
      const { data: days, error: daysError } = await supabase
        .from("rollover_days")
        .select("id, day_number, selection, stake, odds, outcome, notes")
        .eq("challenge_id", challenge.id)
        .eq("user_id", session.user.id)
        .order("day_number", { ascending: true });
      if (!active) return;
      if (daysError) setRolloverError(daysError.message);
      else {
        setRolloverChallengeId(challenge.id);
        setRollover((days || []).map(day => ({
          id: day.id, dayNumber: day.day_number, date: day.notes || challenge.start_date,
          stake: Number(day.stake), odds: Number(day.odds || 0),
          result: day.outcome === "won" ? "win" : day.outcome === "lost" ? "loss" : day.outcome,
          selection: day.selection
        })));
      }
      setRolloverLoading(false);
    }
    loadRollover();
    return () => { active = false; };
  }, [session?.user?.id]);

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
          email: email.trim(), password,
          options: { data: { display_name: displayName.trim() } }
        });
        if (error) throw error;
        setAuthMessage(data.session
          ? "Your account has been created successfully."
          : "Registration received. Check your email for the verification link before signing in.");
      } else if (authMode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setAuthOpen(false);
        setPassword("");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin
        });
        if (error) throw error;
        setAuthMessage("If an account exists for this email, a password recovery link has been sent.");
      }
    } catch (error) {
      setAuthError(error.message || "Something went wrong. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) window.alert(error.message);
    else setSession(null);
  }

  async function loadStandings(event) {
    if (event) event.preventDefault();
    if (!/^\\d+$/.test(standingsLeague) || !/^\\d{4}$/.test(standingsSeason)) {
      setStandingsError("Enter a valid numeric league ID and four-digit season.");
      return;
    }
    setStandingsLoading(true); setStandingsError(""); setStandingsData(null);
    try {
      const response = await fetch(`/api/football?mode=standings&league=${encodeURIComponent(standingsLeague)}&season=${encodeURIComponent(standingsSeason)}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load standings.");
      const league = payload.response?.[0]?.league;
      setStandingsData(league ? { league, rows: league.standings?.[0] || [] } : { league: null, rows: [] });
    } catch (error) { setStandingsError(error.message || "Standings could not be loaded."); }
    finally { setStandingsLoading(false); }
  }

  async function openMatchDetails(match) {
    setSelectedMatch(match);
    setMatchDetails(null);
    setDetailsError("");
    setDetailsLoading(true);
    go("Match Details");
    try {
      const detailParams = new URLSearchParams({mode:"details",fixture:String(match.id)});
      if (match.homeTeamId) detailParams.set("homeTeam", String(match.homeTeamId));
      if (match.awayTeamId) detailParams.set("awayTeam", String(match.awayTeamId));
      const response = await fetch(`/api/football?${detailParams.toString()}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not load match details.");
      setMatchDetails(payload);
    } catch (error) {
      setDetailsError(error.message || "Could not load match details.");
    } finally {
      setDetailsLoading(false);
    }
  }

  function toggleFavorite(id) {
    setFavorites(current => current.includes(id)
      ? current.filter(item => item !== id)
      : [...current, id]);
  }

  async function addRolloverDay(event) {
    event.preventDefault();
    if (!session?.user?.id) {
      setRolloverError("Please sign in to save your rollover challenge.");
      openAuth("login");
      return;
    }
    if (!rollDate || !rollStake || Number(rollStake) <= 0 || Number(rollOdds) <= 1 || !rollSelection.trim()) return;
    setRolloverLoading(true);
    setRolloverError("");
    try {
      let challengeId = rolloverChallengeId;
      if (!challengeId) {
        const { data: challenge, error: createError } = await supabase
          .from("rollover_challenges")
          .insert({
            user_id: session.user.id, title: "60-Day Daily Rollover Challenge",
            starting_stake: Number(rollStake), duration_days: 60,
            start_date: rollDate, status: "active"
          }).select("id").single();
        if (createError) throw createError;
        challengeId = challenge.id;
        setRolloverChallengeId(challengeId);
      }
      const { data: savedDay, error: saveError } = await supabase
        .from("rollover_days")
        .insert({
          challenge_id: challengeId, user_id: session.user.id,
          day_number: Math.max(0, ...rollover.map(day => day.dayNumber || 0)) + 1, selection: rollSelection.trim(), notes: rollDate,
          stake: Number(rollStake), odds: Number(rollOdds),
          outcome: rollResult === "win" ? "won" : rollResult === "loss" ? "lost" : rollResult
        }).select("id").single();
      if (saveError) throw saveError;
      setRollover(old => [...old, {
        id: savedDay.id, dayNumber: Math.max(0, ...rollover.map(day => day.dayNumber || 0)) + 1, date: rollDate, stake: Number(rollStake),
        odds: Number(rollOdds), result: rollResult, selection: rollSelection.trim()
      }].sort((a, b) => a.date.localeCompare(b.date)));
      setRollDate("");
      setRollSelection("");
    } catch (error) {
      setRolloverError(error.message || "Could not save this tracking day.");
    } finally {
      setRolloverLoading(false);
    }
  }

  async function deleteRolloverDay(id) {
    const { error } = await supabase.from("rollover_days").delete().eq("id", id);
    if (error) { setRolloverError(error.message); return; }
    setRollover(old => old.filter(item => item.id !== id));
  }

  const rolloverWins = rollover.filter(day => day.result === "win").length;
  const rolloverLosses = rollover.filter(day => day.result === "loss").length;

  function go(name) {
    setActiveNav(name);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className={dark ? "app dark" : "app light"}>
      <header className="topbar">
        <a className="brand" href="#home" onClick={() => go("Home")}>
          <span className="brand-icon"><Activity size={23}/></span>
          <span>MATCH<span className="brand-blue">INTEL</span><small>SPORTS INTELLIGENCE</small></span>
        </a>
        <nav className={menuOpen ? "nav open" : "nav"}>
          {navItems.map(([name, Icon]) => (
            <button key={name} className={activeNav === name ? "nav-link active" : "nav-link"} onClick={() => go(name)}>
              <Icon size={15}/>{name}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <button className="icon-button" aria-label="Toggle theme" onClick={() => setDark(!dark)}>{dark ? <Sun/> : <Moon/>}</button>
          {session ? <>
            <span className="user-email"><User size={14}/> {session.user.email}</span>
            <button className="sign-in" onClick={signOut}><LogOut size={14}/> Sign out</button>
          </> : <button className="sign-in" onClick={() => openAuth("login")}>Sign in</button>}
          <button className="mobile-menu icon-button" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
        </div>
      </header>

      {authOpen && <div className="modal-backdrop" onClick={() => setAuthOpen(false)}>
        <div className="auth-modal" onClick={event => event.stopPropagation()}>
          <div className="modal-heading">
            <h2>{authMode === "signup" ? "Create your account" : authMode === "reset" ? "Reset your password" : "Welcome back"}</h2>
            <button className="icon-button" onClick={() => setAuthOpen(false)}><X/></button>
          </div>
          <p>{authMode === "signup" ? "Join MATCHINTEL and personalise your sports experience." :
            authMode === "reset" ? "Enter your email to receive a recovery link." : "Sign in to your MATCHINTEL account."}</p>
          <form onSubmit={handleAuth} className="auth-form">
            {authMode === "signup" && <input required value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Your name"/>}
            <input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address"/>
            {authMode !== "reset" && <input required minLength={8} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password (at least 8 characters)"/>}
            {authError && <p className="error-message" role="alert">{authError}</p>}
            {authMessage && <p className="success-message" role="status">{authMessage}</p>}
            <button className="primary-button full-width" disabled={authLoading}>{authLoading ? "Please wait..." :
              authMode === "signup" ? "Create account" : authMode === "reset" ? "Send recovery link" : "Sign in"}</button>
          </form>
          <div className="auth-links">
            {authMode === "login" && <>
              <button onClick={() => openAuth("signup")}>Don't have an account? Create one</button>
              <button onClick={() => openAuth("reset")}>Forgot your password?</button>
            </>}
            {authMode === "signup" && <button onClick={() => openAuth("login")}>Already registered? Sign in</button>}
            {authMode === "reset" && <button onClick={() => openAuth("login")}>Return to sign in</button>}
          </div>
        </div>
      </div>}

      <main id="home">
        {activeNav === "Home" && <>
          <section className="hero">
            <div className="hero-copy">
              <div className="eyebrow"><span className="pulse"/> THE WORLD OF SPORTS, IN ONE PLACE</div>
              <h1>See the game.<br/><span>Understand</span> the game.</h1>
              <p>Global sports coverage, match centres, powerful statistics and data-driven predictions — all in one place.</p>
              <div className="hero-actions">
                <button className="primary-button" onClick={() => go("Live Scores")}>Explore live scores <ChevronRight/></button>
                <button className="secondary-button" onClick={() => go("Predictions")}>Explore predictions</button>
              </div>
              <div className="hero-trust"><span><Globe2 size={15}/> Worldwide sports coverage</span><span><ShieldCheck size={15}/> Clear data transparency</span></div>
            </div>
            <div className="hero-art">
              <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
              <div className="hero-ball">🏆</div>
              <div className="floating-card card-one"><Radio size={16}/> MATCH CENTRE <b>Explore</b></div>
              <div className="floating-card card-two"><BarChart3 size={17}/> SPORTS ANALYTICS <b>Data-led</b></div>
              <div className="hero-stat"><strong>GLOBAL</strong><span>SPORTS COVERAGE</span></div>
            </div>
          </section>
          <section className="ticker"><span className="ticker-label"><Zap size={15}/> MATCHINTEL</span><span>Follow teams • Explore competitions • Understand match statistics and analysis</span></section>
          <section className="section">
            <div className="section-heading"><div><div className="eyebrow">YOUR SPORTS CENTRE</div><h2>Explore sports</h2></div><span className="muted">Choose a sport to filter matches</span></div>
            <div className="sports-grid">
              {sports.map(([emoji, name]) => <button key={name} className={sport === name ? "sport-card selected" : "sport-card"} onClick={() => {setSport(name); go("Live Scores");}}>
                <span>{emoji}</span><b>{name}</b><ChevronRight size={15}/>
              </button>)}
            </div>
          </section>
          <section className="feature-grid section">
            <article className="feature-card"><div className="feature-icon"><Radio/></div><span className="eyebrow">OFFICIAL SOURCES</span><h2>Livestream centre</h2><p>Find official broadcaster links and authorised embedded streams when rights holders make them available.</p><button className="primary-button" onClick={() => go("Livestream")}>Explore livestreams <Play size={16}/></button></article>
            <article className="feature-card"><div className="feature-icon"><Target/></div><span className="eyebrow">DATA-DRIVEN INSIGHTS</span><h2>Prediction centre</h2><p>Explore match outcomes and statistical markets where reliable provider data is available.</p><button className="secondary-button" onClick={() => go("Predictions")}>Explore predictions <ChevronRight size={16}/></button></article>
          </section>
          <section className="premium-banner">
            <div className="premium-symbol"><Crown size={35}/></div>
            <div className="premium-copy"><div className="eyebrow">GO BEYOND THE SCORE</div><h2>Unlock MATCHINTEL Premium</h2><p>Advanced analysis, rare prediction markets and the 60-day rollover tracking challenge.</p></div>
            <div className="premium-price"><strong>$9.99</strong><span>per month · proposed price</span><button className="primary-button" onClick={() => go("Premium")}>Discover Premium <ChevronRight size={16}/></button></div>
          </section>
        </>}

        {(activeNav === "Live Scores" || activeNav === "Fixtures" || activeNav === "Results") && <section className="section page-section">
          <div className="section-heading"><div><div className="eyebrow">MATCHINTEL MATCH CENTRE</div><h2>{activeNav}</h2><p className="muted">Live football data supplied by API-FOOTBALL when available. Other sports will be connected separately.</p></div></div>
          <div className="match-toolbar">
            <div className="sport-tabs"><button className={sport === "All Sports" ? "tab active" : "tab"} onClick={() => setSport("All Sports")}>All Sports</button>
              {sports.map(([, name]) => <button key={name} className={sport === name ? "tab active" : "tab"} onClick={() => setSport(name)}>{name}</button>)}</div>
            <div className="match-tools-right"><label className="group-select">Group by <select value={liveGroupBy} onChange={e => setLiveGroupBy(e.target.value)}><option value="date">Date</option><option value="country-league">Country + League</option><option value="country">Country</option><option value="league">League</option><option value="time">Kick-off time</option></select></label><label className="search-box"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search teams, leagues or countries..."/></label></div>
          </div>
          {apiLoading && <p className="muted">Loading live football data...</p>}
          {apiError && <div className="notice-card"><h3>Sports data unavailable</h3><p>{apiError}</p><p>Check that API_SPORTS_KEY is saved in Vercel and the latest deployment is ready.</p></div>}
          {apiNotice && !apiLoading && <p className="demo-note">{apiNotice}</p>}
          {groupedMatches.map(([groupLabel, matches]) => <section className="match-group" key={groupLabel}>
            <div className="match-group-heading"><h3>{liveGroupBy === "date" ? (matches[0]?.kickoffDateLabel || groupLabel) : groupLabel}</h3><span>{matches.length} {matches.length === 1 ? "match" : "matches"}</span></div>
            <div className="match-grid">{matches.map(match => <article className="match-card" key={match.id}>
              <div className="match-card-top"><span>{match.country} · {match.league} · {match.sport}</span><button className="star-button" onClick={() => toggleFavorite(match.id)}><Star size={17} fill={favorites.includes(match.id) ? "#f4bd55" : "none"} color={favorites.includes(match.id) ? "#f4bd55" : "currentColor"}/></button></div>
              <div className="teams"><div className="team">{match.homeLogo ? <img className="team-logo" src={match.homeLogo} alt="" loading="lazy"/> : <span className="team-mark">{match.home.slice(0,1)}</span>}<b>{match.home}</b></div><div className="score"><strong>{match.score}</strong><span className={match.live ? "match-live" : "match-time"}>{getLiveClock(match)}</span><small className="kickoff-time">{match.kickoffTime} WAT</small>{!match.live && <small className="kickoff-countdown">{getKickoffCountdown(match)}</small>}</div><div className="team away">{match.awayLogo ? <img className="team-logo" src={match.awayLogo} alt="" loading="lazy"/> : <span className="team-mark away-mark">{match.away.slice(0,1)}</span>}<b>{match.away}</b></div></div>
              <div className="match-card-bottom"><span>{favorites.includes(match.id) ? "Saved to this session" : "API-FOOTBALL data"}</span><button onClick={() => openMatchDetails(match)}>Match details <ChevronRight size={14}/></button></div>
            </article>)}</div>
          </section>)}
          <p className="demo-note">Football data depends on API coverage, subscription limits and provider update times. Other sports are not connected yet.</p>
        </section>}

        {activeNav === "Standings" && <section className="section page-section">
          <div className="eyebrow">COMPETITION TABLES</div><h2>League standings</h2>
          <p className="muted">Enter the API-FOOTBALL league ID and season to load the official table for that competition.</p>
          <form className="standings-toolbar" onSubmit={loadStandings}>
            <label>League ID<input inputMode="numeric" value={standingsLeague} onChange={e=>setStandingsLeague(e.target.value)} placeholder="e.g. 39" required/></label>
            <label>Season<input inputMode="numeric" value={standingsSeason} onChange={e=>setStandingsSeason(e.target.value)} placeholder="e.g. 2026" required/></label>
            <button className="primary-button" disabled={standingsLoading}>{standingsLoading?"Loading...":"Load table"}</button>
          </form>
          <p className="demo-note">Example league IDs: Premier League 39, La Liga 140, Bundesliga 78, Serie A 135, Ligue 1 61. Season must be supported by your API plan.</p>
          {standingsError && <div className="notice-card"><p className="error-message">{standingsError}</p></div>}
          {standingsData && <>
            <div className="section-heading"><div><h3>{standingsData.league?.name || "League table"}</h3><p className="muted">{standingsData.league?.country || ""} · {standingsData.league?.season || standingsSeason}</p></div></div>
            {standingsData.rows.length ? <div className="comparison-table-wrap"><table className="comparison-table standings-table"><thead><tr><th>#</th><th>Team</th><th>MP</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>Pts</th><th>Form</th></tr></thead><tbody>
              {standingsData.rows.map(row=><tr key={row.team?.id}><td>{row.rank}</td><td><span className="standing-team">{row.team?.logo && <img src={row.team.logo} alt="" loading="lazy"/>}<b>{row.team?.name || "Team"}</b></span></td><td>{row.all?.played ?? "—"}</td><td>{row.all?.win ?? "—"}</td><td>{row.all?.draw ?? "—"}</td><td>{row.all?.lose ?? "—"}</td><td>{row.all?.goals?.for ?? "—"}</td><td>{row.all?.goals?.against ?? "—"}</td><td>{row.goalsDiff ?? "—"}</td><td><b>{row.points ?? "—"}</b></td><td>{row.form || "—"}</td></tr>)}
            </tbody></table></div> : <div className="notice-card"><p>No standings were returned for this league and season.</p></div>}
          </>}
        </section>}

        {activeNav === "Match Details" && <section className="section page-section match-detail-page">
          <button className="secondary-button" onClick={() => go("Live Scores")} style={{marginBottom:22}}>← Back to matches</button>
          {selectedMatch ? <>
            <div className="eyebrow">MATCHINTEL · FULL MATCH CENTRE</div>
            <h2>{selectedMatch.home} vs {selectedMatch.away}</h2>
            <p className="muted">{selectedMatch.country} · {selectedMatch.league} · {selectedMatch.kickoffTime}</p>
            <div className="detail-scoreboard">
              <div className="detail-team">
                {selectedMatch.homeLogo ? <img className="detail-team-logo" src={selectedMatch.homeLogo} alt="" /> : <span className="team-mark">{selectedMatch.home.slice(0,1)}</span>}
                <b>{selectedMatch.home}</b>
              </div>
              <div className="detail-score"><strong>{selectedMatch.score}</strong><span>{getLiveClock(selectedMatch)}</span>{selectedMatch.statusLong && <small>{selectedMatch.statusLong}</small>}</div>
              <div className="detail-team">
                {selectedMatch.awayLogo ? <img className="detail-team-logo" src={selectedMatch.awayLogo} alt="" /> : <span className="team-mark away-mark">{selectedMatch.away.slice(0,1)}</span>}
                <b>{selectedMatch.away}</b>
              </div>
            </div>
            {(selectedMatch.venue || selectedMatch.round || selectedMatch.referee) && <div className="fixture-meta">
              {selectedMatch.venue && <span><b>Venue</b>{selectedMatch.venue}{selectedMatch.city ? `, ${selectedMatch.city}` : ""}</span>}
              {selectedMatch.round && <span><b>Round</b>{selectedMatch.round}</span>}
              {selectedMatch.referee && <span><b>Referee</b>{selectedMatch.referee}</span>}
              {selectedMatch.season && <span><b>Season</b>{selectedMatch.season}</span>}
            </div>}
            {matchDetails && <section className="detail-section">
              <div className="section-heading"><div><div className="eyebrow">FORM & HISTORY</div><h2>Recent form and head-to-head</h2></div></div>
              <div className="form-comparison-grid">
                {[
                  {label:selectedMatch.home,items:matchDetails.homeRecent || [],teamId:selectedMatch.homeTeamId},
                  {label:selectedMatch.away,items:matchDetails.awayRecent || [],teamId:selectedMatch.awayTeamId}
                ].map((team,index)=><article className="form-card" key={team.label}>
                  <h3>{team.label}</h3>
                  {team.items.length ? <div className="recent-results">
                    {team.items.map((item,resultIndex)=>{
                      const isHome=item.teams?.home?.id===team.teamId;
                      const scored=isHome?item.goals?.home:item.goals?.away;
                      const conceded=isHome?item.goals?.away:item.goals?.home;
                      const outcome=scored==null||conceded==null?"—":scored>conceded?"W":scored<conceded?"L":"D";
                      return <div className="recent-result" key={item.fixture?.id || resultIndex}>
                        <span className={`form-outcome form-${outcome.toLowerCase()}`}>{outcome}</span>
                        <span className="recent-opponent">{isHome?item.teams?.away?.name:item.teams?.home?.name}</span>
                        <b>{scored ?? "—"} - {conceded ?? "—"}</b>
                        <small>{item.fixture?.date?new Date(item.fixture.date).toLocaleDateString(): "Date unavailable"}</small>
                      </div>;
                    })}
                  </div> : <p className="muted">Recent results are not available for this team.</p>}
                </article>)}
              </div>
              <article className="h2h-card">
                <div className="h2h-heading"><h3>Previous meetings</h3><span>Last {Math.min(5,(matchDetails.headToHead || []).length)} supplied</span></div>
                {matchDetails.headToHead?.length ? <div className="h2h-list">
                  {matchDetails.headToHead.map((item,index)=><div className="h2h-row" key={item.fixture?.id || index}>
                    <span>{item.fixture?.date?new Date(item.fixture.date).toLocaleDateString():"Date unavailable"}</span>
                    <b>{item.teams?.home?.name || "Home"}</b>
                    <strong>{item.goals?.home ?? "—"} : {item.goals?.away ?? "—"}</strong>
                    <b>{item.teams?.away?.name || "Away"}</b>
                    <small>{item.league?.name || ""}</small>
                  </div>)}
                </div> : <p className="muted">No previous meetings were supplied for these teams.</p>}
              </article>
            </section>}
            {detailsLoading && <div className="notice-card"><p>Loading match events, statistics and team form…</p></div>}
            {detailsError && <div className="notice-card"><p className="error-message">{detailsError}</p><button className="secondary-button" onClick={() => openMatchDetails(selectedMatch)}>Try again</button></div>}
            {matchDetails && <>
              <section className="detail-section">
                <div className="section-heading"><div><div className="eyebrow">SIDE-BY-SIDE COMPARISON</div><h2>Team statistics</h2></div></div>
                {matchDetails.statistics?.length ? <div className="comparison-table-wrap">
                  <table className="comparison-table">
                    <thead><tr><th>{matchDetails.statistics[0]?.team?.name || selectedMatch.home}</th><th>Statistic</th><th>{matchDetails.statistics[1]?.team?.name || selectedMatch.away}</th></tr></thead>
                    <tbody>{(matchDetails.statistics[0]?.statistics || []).map((stat,index)=>{
                      const awayStat=matchDetails.statistics[1]?.statistics?.find(item=>item.type===stat.type);
                      const homeValue=stat.value ?? "—";
                      const awayValue=awayStat?.value ?? "—";
                      const numeric=value=>typeof value==="number"?value:typeof value==="string"&&value.endsWith("%")?Number(value.slice(0,-1)):NaN;
                      const homeNumber=numeric(homeValue), awayNumber=numeric(awayValue);
                      return <tr key={stat.type || index}><td className={homeNumber>awayNumber?"stat-better":""}>{homeValue}</td><th>{stat.type}</th><td className={awayNumber>homeNumber?"stat-better":""}>{awayValue}</td></tr>;
                    })}</tbody>
                  </table>
                </div> : <p className="muted">Team statistics are not available for this fixture yet.</p>}
              </section>
              <section className="detail-section">
                <div className="section-heading"><div><div className="eyebrow">TEAM SHEETS</div><h2>Starting lineups & formations</h2></div></div>
                {matchDetails.lineups?.length ? <div className="lineups-grid">
                  {matchDetails.lineups.map((teamLineup,index)=><article className="lineup-card" key={teamLineup.team?.id || teamLineup.team?.name || index}>
                    <div className="lineup-heading">
                      <div><h3>{teamLineup.team?.name || (index===0?selectedMatch.home:selectedMatch.away)}</h3><span>{teamLineup.formation || "Formation not supplied"}</span></div>
                      <span className="lineup-badge">STARTING XI</span>
                    </div>
                    <div className="lineup-list">
                      {(teamLineup.startXI || []).map((entry,playerIndex)=><div className="lineup-player" key={entry.player?.id || playerIndex}>
                        <span className="lineup-number">{entry.player?.number ?? "—"}</span>
                        <span className="lineup-player-name">{entry.player?.name || "Player name unavailable"}</span>
                        <span className="lineup-position">{entry.player?.pos || ""}{entry.player?.grid ? ` · ${entry.player.grid}` : ""}</span>
                      </div>)}
                    </div>
                    {teamLineup.substitutes?.length > 0 && <details className="substitutes-list">
                      <summary>Substitutes ({teamLineup.substitutes.length})</summary>
                      {teamLineup.substitutes.map((entry,subIndex)=><div className="lineup-player" key={entry.player?.id || subIndex}>
                        <span className="lineup-number">{entry.player?.number ?? "—"}</span>
                        <span className="lineup-player-name">{entry.player?.name || "Player name unavailable"}</span>
                        <span className="lineup-position">{entry.player?.pos || "Substitute"}</span>
                      </div>)}
                    </details>}
                    {teamLineup.coach?.name && <p className="lineup-coach">Coach: {teamLineup.coach.name}</p>}
                  </article>)}
                </div> : <p className="muted">Lineups have not been released or are not included in the provider's coverage for this fixture.</p>}
              </section>
              <section className="detail-section">
                <div className="section-heading"><div><div className="eyebrow">MATCH TIMELINE</div><h2>Goals, cards and substitutions</h2></div></div>
                {matchDetails.events?.length ? <div className="event-timeline">
                  {matchDetails.events.map((event,index)=><article className="event-row" key={index}>
                    <span className="event-minute">{event.time?.elapsed ?? "—"}'{event.time?.extra ? `+${event.time.extra}` : ""}</span>
                    <span className="event-symbol">{event.type==="Goal"?"⚽":event.detail?.toLowerCase().includes("red")?"🟥":event.type==="Card"?"🟨":event.type==="subst"?"🔄":"•"}</span>
                    <div><b>{event.type || "Match event"} · {event.detail || "Update"}</b><p>{event.team?.name || ""}{event.player?.name ? ` · ${event.player.name}` : ""}{event.assist?.name ? ` · Assist: ${event.assist.name}` : ""}{event.assist?.name && event.assist?.number ? ` (#${event.assist.number})` : ""}</p></div>
                  </article>)}
                </div> : <p className="muted">No events have been supplied for this fixture yet.</p>}
              </section>
            </>}
            <p className="demo-note">Statistics and events depend on the competition and provider coverage. A highlighted value indicates the higher numerical figure, not necessarily better performance.</p>
          </> : <div className="notice-card"><h3>No match selected</h3><p>Return to Live Scores and choose Match details on a fixture.</p></div>}
        </section>}
        {activeNav === "Livestream" && <section className="section page-section">
          <div className="eyebrow">WATCH THE ACTION</div><h2>Official livestream directory</h2>
          <div className="notice-card"><Radio size={28}/><h3>Broadcaster integration is not connected yet</h3><p>This section is reserved for official broadcaster websites, apps and authorised embedded streams. Availability and viewing rights depend on your country and the broadcaster's terms.</p><span className="status-pill">Awaiting licensed provider links</span></div>
        </section>}

        {activeNav === "Predictions" && <section className="section page-section">
          <div className="eyebrow">STATISTICAL INSIGHTS</div><h2>Prediction centre</h2>
          <div className="feature-grid prediction-markets">
            {["Match winner & double chance","Totals & both teams to score","Correct score & half-time/full-time","Asian handicap","Shots & shots on target","Corners & offsides","Cards, fouls & penalties","Player goalscorer & assists","Sport-specific markets"].map(item => <article className="market-card" key={item}><Target size={19}/><b>{item}</b><span>Provider data required</span></article>)}
          </div>
          <p className="demo-note">No probability or tip is generated here yet. Predictions require licensed, reliable historical and current data; no outcome is guaranteed.</p>
        </section>}

        {activeNav === "Rollover Challenge" && <section className="section page-section">
          <div className="eyebrow">PREMIUM TRACKING TOOL · 18+</div><h2>60-day Daily Rollover Challenge</h2>
          <p className="muted">Track a personal challenge record. This tool does not accept money, place bets or guarantee returns.</p>
          <div className="roll-stats"><div><strong>{rollover.length}/60</strong><span>Days recorded</span></div><div><strong>{rolloverWins}</strong><span>Wins</span></div><div><strong>{rolloverLosses}</strong><span>Losses</span></div></div>
          <form className="roll-form" onSubmit={addRolloverDay}>
            <label>Date<input type="date" required value={rollDate} onChange={e => setRollDate(e.target.value)}/></label>
            <label>Daily selection<input type="text" required placeholder="e.g. Team to win" value={rollSelection} onChange={e => setRollSelection(e.target.value)}/></label>
            <label>Stake amount<input type="number" min="1" required value={rollStake} onChange={e => setRollStake(e.target.value)}/></label>
            <label>Decimal odds<input type="number" min="1.01" step="0.01" required value={rollOdds} onChange={e => setRollOdds(e.target.value)}/></label>
            <label>Outcome<select value={rollResult} onChange={e => setRollResult(e.target.value)}><option value="pending">Pending</option><option value="win">Win</option><option value="loss">Loss</option><option value="void">Void</option></select></label>
            <button className="primary-button" disabled={rolloverLoading}><Plus size={16}/> {rolloverLoading ? "Saving..." : "Add tracking day"}</button>
          </form>
          {!session && <p className="muted">Sign in to save your challenge across devices.</p>}
          {rolloverError && <p className="auth-error">{rolloverError}</p>}
          <div className="roll-list">{rolloverLoading && rollover.length === 0 ? <p className="muted">Loading your saved challenge...</p> : rollover.length === 0 ? <p className="muted">No days recorded yet. Add your first day to save it to your account.</p> : rollover.map((day, index) => <div className="roll-row" key={day.id}><b>Day {day.dayNumber || index + 1}</b><span>{day.date}</span><span>{day.selection}</span><span>Stake: {day.stake.toLocaleString()}</span><span>Odds: {day.odds.toFixed(2)}</span><span className={`result-${day.result}`}>{day.result}</span><button className="icon-button" onClick={() => deleteRolloverDay(day.id)} aria-label="Delete tracking day"><Minus size={14}/></button></div>)}</div>
          <p className="demo-note">Responsible gambling: 18+ only where lawful. Set limits, never chase losses, and do not stake money you cannot afford to lose. Laws vary by country.</p>
        </section>}

        {activeNav === "Premium" && <section className="section page-section">
          <div className="eyebrow">MEMBERSHIP</div><h2>Choose your MATCHINTEL experience</h2>
          <div className="plans-grid">
            <article className="plan-card"><h3>Free</h3><strong>$0</strong><p>Basic match information and discovery.</p><ul><li>Sports and match finder</li><li>Basic statistics when available</li><li>Favourite teams in your session</li><li>Official free-stream links when available</li></ul><span className="status-pill">Available</span></article>
            <article className="plan-card premium-plan"><h3>Premium</h3><strong>$9.99 <small>/ month</small></strong><p>Proposed pricing — payment processing is not connected.</p><ul><li>Advanced statistical analysis</li><li>Expanded prediction markets</li><li>Match history and insights</li><li>60-day rollover tracking challenge</li><li>Personalised alerts when configured</li></ul><span className="status-pill">Payment provider required</span></article>
          </div>
          <p className="demo-note">Annual proposed price: $99.99. Prices are planning figures, not an active offer. Paid broadcaster content still requires a valid broadcaster subscription.</p>
        </section>}
      </main>

      <footer className="footer"><a className="brand" href="#home" onClick={() => go("Home")}><span className="brand-icon"><Activity size={21}/></span><span>MATCH<span className="brand-blue">INTEL</span><small>SPORTS INTELLIGENCE</small></span></a><p>Sports Intelligence • Statistics • Predictions</p><span>© 2026 MATCHINTEL</span></footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App/>);
