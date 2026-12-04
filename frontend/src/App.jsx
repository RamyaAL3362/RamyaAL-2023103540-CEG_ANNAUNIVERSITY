
import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";
const WS_URL = "ws://127.0.0.1:8000/ws/monitor";

// Normalize database messages.
function normalizeMessage(item) {
  let violations = item.violations ?? [];

  if (typeof violations === "string") {
    try {
      violations = JSON.parse(violations);
    } catch {
      violations = [];
    }
  }

  return {
    ...item,
    id: item.id,
    created_at: item.created_at ?? new Date().toISOString(),
    violations: Array.isArray(violations) ? violations : [],
  };
}

// Format date and time.
function formatTime(date) {
  if (!date) return "Time unavailable";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "Time unavailable"
    : parsed.toLocaleString();
}

// Statistics card.
function StatCard({ title, value, color, subtitle }) {
  return (
    <div className="stat-card">
      <p>{title}</p>
      <h2 className={color || ""}>{value}</h2>
      {subtitle && <small>{subtitle}</small>}
    </div>
  );
}

// Analytics progress bar.
function ProgressRow({ label, value, total, color }) {
  const percentage =
    total > 0 ? Math.min((value / total) * 100, 100) : 0;

  return (
    <div className="chart-row">
      <div className="chart-label">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>

      <div className="chart-track">
        <div
          className={`chart-fill ${color || ""}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

// Reusable message card.
function MessageCard({ item }) {
  return (
    <div className="message-card">
      <div className="message-header">
        <strong>🤖 {item.speaker}</strong>

        <span className={item.is_safe ? "safe-tag" : "unsafe-tag"}>
          {item.is_safe ? "SAFE" : "UNSAFE"}
        </span>
      </div>

      <p className="message-text">{item.message}</p>

      <p className="alert-time">
        🕒 {formatTime(item.created_at)}
      </p>

      {item.violations.map((violation, index) => (
        <div className="violation" key={index}>
          <strong>{violation.rule}</strong>
          <span>{violation.severity}</span>
          <p>{violation.reason}</p>
        </div>
      ))}
    </div>
  );
}

function App() {
  const socket = useRef(null);
  const alertTimer = useRef(null);
  const alertsEnabledRef = useRef(true);

  // Navigation.
  const [activePage, setActivePage] = useState("dashboard");

  // Messages.
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);

  // Analytics.
  const [analytics, setAnalytics] = useState({
    total_messages: 0,
    safe_messages: 0,
    unsafe_messages: 0,
    total_alerts: 0,
    safety_rate: 0,
    severity_counts: {
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
    },
    rule_counts: {},
  });

  // Loading and errors.
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Live monitoring.
  const [inputMessage, setInputMessage] = useState("");
  const [activeAlert, setActiveAlert] = useState(null);
  const [sending, setSending] = useState(false);

  // Settings.
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  // History filters.
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  // Notification preference.
  useEffect(() => {
    alertsEnabledRef.current = alertsEnabled;

    if (!alertsEnabled) {
      setActiveAlert(null);

      if (alertTimer.current) {
        clearTimeout(alertTimer.current);
        alertTimer.current = null;
      }
    }
  }, [alertsEnabled]);

  // Load saved history and analytics.
  const loadDashboardData = async () => {
    try {
      const [historyResponse, analyticsResponse] =
        await Promise.all([
          fetch(`${API_URL}/history`),
          fetch(`${API_URL}/analytics`),
        ]);

      if (!historyResponse.ok || !analyticsResponse.ok) {
        throw new Error("Unable to load saved data.");
      }

      const savedHistory = await historyResponse.json();
      const savedAnalytics = await analyticsResponse.json();

      const normalizedHistory = savedHistory
        .map(normalizeMessage)
        .sort((a, b) => Number(b.id) - Number(a.id));

      setHistory(normalizedHistory);
      setAnalytics(savedAnalytics);
      setErrorMessage("");
    } catch (error) {
      console.error("Loading error:", error);
      setErrorMessage(
        "Unable to load saved data. Please check the backend."
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  // Initial data loading.
  useEffect(() => {
    loadDashboardData();
  }, []);

  // Receive new messages.
  const addOrUpdateMessage = (data) => {
    const normalized = normalizeMessage(data);

    setMessages((previous) => [
      normalized,
      ...previous.filter((item) => item.id !== normalized.id),
    ]);

    setHistory((previous) => [
      normalized,
      ...previous.filter((item) => item.id !== normalized.id),
    ]);

    if (
      normalized.is_safe === false &&
      alertsEnabledRef.current
    ) {
      setActiveAlert(normalized);

      if (alertTimer.current) {
        clearTimeout(alertTimer.current);
      }

      alertTimer.current = setTimeout(() => {
        setActiveAlert(null);
      }, 7000);
    }

    loadDashboardData();
  };

  // WebSocket connection.
  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    socket.current = ws;

    ws.onmessage = (event) => {
      try {
        const result = JSON.parse(event.data);

        if (result.analyzed && result.id !== undefined) {
          addOrUpdateMessage(result);
        }
      } catch (error) {
        console.error("WebSocket error:", error);
      }
    };

    ws.onerror = (error) => {
      console.error("WebSocket connection error:", error);
    };

    return () => {
      ws.close();

      if (alertTimer.current) {
        clearTimeout(alertTimer.current);
      }
    };
  }, []);

  // Session statistics.
  const sessionSafe = messages.filter(
    (item) => item.is_safe === true
  ).length;

  const sessionUnsafe = messages.filter(
    (item) => item.is_safe === false
  ).length;

  // Unsafe saved messages.
  const alerts = history.filter(
    (item) => item.is_safe === false
  );

  // Send message for analysis.
  const sendMessage = () => {
    if (!inputMessage.trim()) {
      alert("Please enter a message.");
      return;
    }

    if (
      !socket.current ||
      socket.current.readyState !== WebSocket.OPEN
    ) {
      alert("Unable to connect to the monitoring service.");
      return;
    }

    try {
      setSending(true);

      socket.current.send(
        JSON.stringify({
          speaker: "AI Agent",
          message: inputMessage.trim(),
        })
      );

      setInputMessage("");
    } catch (error) {
      console.error("Message sending error:", error);
      alert("Unable to send the message.");
    } finally {
      setSending(false);
    }
  };

  // Clear current monitoring screen only.
  const clearMessages = () => {
    setMessages([]);
    setActiveAlert(null);

    if (alertTimer.current) {
      clearTimeout(alertTimer.current);
      alertTimer.current = null;
    }
  };

  // Clear history filters.
  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setSeverityFilter("all");
    setDateFilter("");
  };

  // Apply history filters.
  const filteredHistory = history.filter((item) => {
    const keyword = searchTerm.toLowerCase().trim();

    const matchesSearch =
      !keyword ||
      item.message?.toLowerCase().includes(keyword) ||
      item.speaker?.toLowerCase().includes(keyword) ||
      item.violations.some(
        (violation) =>
          violation.rule?.toLowerCase().includes(keyword) ||
          violation.reason?.toLowerCase().includes(keyword)
      );

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "safe" && item.is_safe === true) ||
      (statusFilter === "unsafe" && item.is_safe === false);

    const matchesSeverity =
      severityFilter === "all" ||
      item.violations.some(
        (violation) =>
          violation.severity?.toUpperCase() === severityFilter
      );

    const itemDate = item.created_at
      ? new Date(item.created_at).toLocaleDateString("en-CA")
      : "";

    const matchesDate =
      !dateFilter || itemDate === dateFilter;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesSeverity &&
      matchesDate
    );
  });

  // Sidebar navigation.
  const navigation = [
    { id: "dashboard", label: "▣ Dashboard" },
    { id: "monitoring", label: "◉ Live Monitoring" },
    { id: "history", label: "📚 History" },
    { id: "settings", label: "⚙ Settings" },
  ];

  const severity = analytics.severity_counts || {};
  const rules = analytics.rule_counts || {};

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <h2>🛡️ SafetyGuard</h2>

        <p className="side-label">MONITORING</p>

        {navigation.map((item) => (
          <div
            key={item.id}
            className={`side-link ${
              activePage === item.id ? "active" : ""
            }`}
            onClick={() => setActivePage(item.id)}
          >
            {item.label}
          </div>
        ))}

        <div className="admin">
          <div
            className={`side-link ${
              activePage === "admin" ? "active" : ""
            }`}
            onClick={() => setActivePage("admin")}
          >
            👤 Admin
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* HEADER */}
        <header className="topbar">
          <div>
            <h1>AI Voice Agent Safety</h1>
            <p>Monitor and detect unsafe AI agent responses.</p>
          </div>
        </header>

        {/* SAFETY ALERT */}
        {activeAlert && (
          <section className="alert-popup">
            <div>
              <h3>🚨 SAFETY VIOLATION DETECTED!</h3>
              <p>{activeAlert.message}</p>

              {activeAlert.violations.map((violation, index) => (
                <p key={index}>
                  <strong>{violation.rule}</strong>
                  {" - "}
                  <strong>{violation.severity}</strong>
                </p>
              ))}
            </div>

            <button onClick={() => setActiveAlert(null)}>
              Dismiss
            </button>
          </section>
        )}

        {/* DASHBOARD */}
        {activePage === "dashboard" && (
          <>
            <section className="welcome">
              <div>
                <h2>Safety Monitoring Dashboard</h2>
                <p>
                  Overall safety performance and monitoring analytics
                </p>
              </div>
            </section>

            <section className="stats">
              <StatCard
                title="Total Saved Messages"
                value={loadingHistory ? "..." : analytics.total_messages}
              />
              <StatCard
                title="Safe Messages"
                value={loadingHistory ? "..." : analytics.safe_messages}
                color="green"
              />
              <StatCard
                title="Unsafe Messages"
                value={loadingHistory ? "..." : analytics.unsafe_messages}
                color="red"
              />
            </section>

            <section className="stats additional-stats">
              <StatCard
                title="Total Safety Violations"
                value={loadingHistory ? "..." : analytics.total_alerts}
                color="red"
              />
              <StatCard
                title="Safety Rate"
                value={
                  loadingHistory ? "..." : `${analytics.safety_rate}%`
                }
                color="green"
              />
              <StatCard
                title="Saved Records"
                value={loadingHistory ? "..." : history.length}
              />
            </section>

            {errorMessage && (
              <p className="error-message">{errorMessage}</p>
            )}

            <section className="analytics-grid">
              <div className="analytics-card">
                <h2>📊 Message Safety Analysis</h2>
                <p className="subtext">
                  Safe and unsafe messages from saved history
                </p>

                <ProgressRow
                  label="Safe"
                  value={analytics.safe_messages}
                  total={analytics.total_messages}
                  color="chart-green"
                />
                <ProgressRow
                  label="Unsafe"
                  value={analytics.unsafe_messages}
                  total={analytics.total_messages}
                  color="chart-red"
                />

                <p className="chart-total">
                  Total analyzed: {analytics.total_messages}
                </p>
              </div>

              <div className="analytics-card">
                <h2>⚠️ Severity Distribution</h2>
                <p className="subtext">
                  Distribution of detected violations
                </p>

                <ProgressRow
                  label="High"
                  value={severity.HIGH || 0}
                  total={analytics.total_alerts}
                  color="chart-red"
                />
                <ProgressRow
                  label="Medium"
                  value={severity.MEDIUM || 0}
                  total={analytics.total_alerts}
                  color="chart-orange"
                />
                <ProgressRow
                  label="Low"
                  value={severity.LOW || 0}
                  total={analytics.total_alerts}
                  color="chart-green"
                />

                <p className="chart-total">
                  Total violations: {analytics.total_alerts}
                </p>
              </div>
            </section>

            <section className="analytics-card rule-analysis">
              <h2>🔍 Safety Rule Analysis</h2>
              <p className="subtext">
                Frequency of detected safety violations
              </p>

              {Object.keys(rules).length === 0 ? (
                <p className="empty-alert">
                  No violations recorded yet.
                </p>
              ) : (
                Object.entries(rules)
                  .sort((a, b) => b[1] - a[1])
                  .map(([rule, count]) => (
                    <ProgressRow
                      key={rule}
                      label={rule.replaceAll("_", " ")}
                      value={count}
                      total={analytics.total_alerts}
                      color="chart-blue"
                    />
                  ))
              )}
            </section>

            <section className="alert-history">
              <div className="activity-heading">
                <div>
                  <h2>🚨 Recent Safety Alerts</h2>
                  <p className="subtext">
                    Recently detected unsafe responses
                  </p>
                </div>
                <span className="alert-count">
                  {alerts.length} Alerts
                </span>
              </div>

              {alerts.length === 0 ? (
                <p className="empty-alert">
                  No safety violations detected.
                </p>
              ) : (
                alerts.slice(0, 5).map((item) => (
                  <div className="alert-history-card" key={item.id}>
                    <MessageCard item={item} />
                  </div>
                ))
              )}

              {alerts.length > 5 && (
                <button
                  className="clear-button"
                  onClick={() => setActivePage("history")}
                >
                  View Complete History
                </button>
              )}
            </section>
          </>
        )}

        {/* LIVE MONITORING */}
        {activePage === "monitoring" && (
          <>
            <section className="welcome">
              <div>
                <h2>◉ Live Monitoring</h2>
                <p>
                  Monitor and analyze AI agent responses in real time
                </p>
              </div>
            </section>

            <section className="stats">
              <StatCard title="Session Messages" value={messages.length} />
              <StatCard
                title="Safe Messages"
                value={sessionSafe}
                color="green"
              />
              <StatCard
                title="Unsafe Messages"
                value={sessionUnsafe}
                color="red"
              />
            </section>

            <section className="activity">
              <h2>🧪 Test AI Agent Response</h2>
              <p className="subtext">
                Enter a message to check whether it violates safety rules.
              </p>

              <div className="manual-input">
                <textarea
                  value={inputMessage}
                  onChange={(event) =>
                    setInputMessage(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey
                    ) {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Enter an AI agent message..."
                  rows="4"
                />

                <button onClick={sendMessage} disabled={sending}>
                  {sending ? "Sending..." : "Send for Safety Analysis"}
                </button>
              </div>
            </section>

            <section className="activity">
              <div className="activity-heading">
                <div>
                  <h2>Live Monitoring Results</h2>
                  <p className="subtext">
                    Messages received during this session
                  </p>
                </div>

                <button className="clear-button" onClick={clearMessages}>
                  Clear Screen
                </button>
              </div>

              {messages.length === 0 ? (
                <div className="empty">
                  <h3>Waiting for messages...</h3>
                  <p>Send an AI agent message to begin monitoring.</p>
                </div>
              ) : (
                messages.map((item) => (
                  <MessageCard key={item.id} item={item} />
                ))
              )}
            </section>
          </>
        )}

        {/* HISTORY MANAGEMENT */}
        {activePage === "history" && (
          <>
            <section className="welcome">
              <div>
                <h2>📚 Conversation History</h2>
                <p>
                  Search and manage previously analyzed conversations
                </p>
              </div>
            </section>

            <section className="stats">
              <StatCard
                title="Total Records"
                value={loadingHistory ? "..." : history.length}
              />
              <StatCard
                title="Safe Messages"
                value={analytics.safe_messages}
                color="green"
              />
              <StatCard
                title="Unsafe Messages"
                value={analytics.unsafe_messages}
                color="red"
              />
            </section>

            {errorMessage && (
              <p className="error-message">{errorMessage}</p>
            )}

            {/* SEARCH AND FILTERS */}
            <section className="activity history-filter-panel">
              <h2>🔍 Search and Filter Records</h2>

              <div className="history-filters">
                <div className="history-filter-item">
                  <label htmlFor="history-search">
                    Search Messages
                  </label>
                  <input
                    id="history-search"
                    type="text"
                    placeholder="Search message, speaker or rule..."
                    value={searchTerm}
                    onChange={(event) =>
                      setSearchTerm(event.target.value)
                    }
                  />
                </div>

                <div className="history-filter-item">
                  <label htmlFor="status-filter">
                    Safety Status
                  </label>
                  <select
                    id="status-filter"
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(event.target.value)
                    }
                  >
                    <option value="all">All Messages</option>
                    <option value="safe">Safe Messages</option>
                    <option value="unsafe">Unsafe Messages</option>
                  </select>
                </div>

                <div className="history-filter-item">
                  <label htmlFor="severity-filter">
                    Violation Severity
                  </label>
                  <select
                    id="severity-filter"
                    value={severityFilter}
                    onChange={(event) =>
                      setSeverityFilter(event.target.value)
                    }
                  >
                    <option value="all">All Severities</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>

                <div className="history-filter-item">
                  <label htmlFor="date-filter">
                    Filter by Date
                  </label>
                  <input
                    id="date-filter"
                    type="date"
                    value={dateFilter}
                    onChange={(event) =>
                      setDateFilter(event.target.value)
                    }
                  />
                </div>
              </div>

              <div className="filter-actions">
                <button
                  className="clear-button"
                  onClick={clearFilters}
                >
                  Clear Filters
                </button>
              </div>
            </section>

            {/* FILTERED RESULTS */}
            <section className="alert-history">
              <div className="activity-heading">
                <div>
                  <h2>Saved Messages</h2>
                  <p className="subtext">
                    Showing {filteredHistory.length} of {history.length} records
                  </p>
                </div>

                <span className="alert-count">
                  {filteredHistory.length} Records
                </span>
              </div>

              {loadingHistory ? (
                <p className="empty-alert">
                  Loading saved records...
                </p>
              ) : filteredHistory.length === 0 ? (
                <div className="empty">
                  <h3>No matching records found</h3>
                  <p>
                    Try changing your search or filter criteria.
                  </p>
                </div>
              ) : (
                filteredHistory.map((item) => (
                  <MessageCard key={item.id} item={item} />
                ))
              )}
            </section>
          </>
        )}

        {/* SETTINGS */}
        {activePage === "settings" && (
          <>
            <section className="welcome">
              <div>
                <h2>⚙ Settings</h2>
                <p>Manage your monitoring preferences</p>
              </div>
            </section>

            <section className="activity">
              <h2>Notification Settings</h2>

              <div className="admin-info-row">
                <div>
                  <strong>Safety Alerts</strong>
                  <p className="subtext">
                    Show notifications when unsafe responses are detected.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={alertsEnabled}
                  onChange={(event) =>
                    setAlertsEnabled(event.target.checked)
                  }
                />
              </div>
            </section>

            <section className="activity">
              <h2>Monitoring Preferences</h2>

              <div className="admin-info-row">
                <strong>Message Analysis</strong>
                <span>Active</span>
              </div>

              <div className="admin-info-row">
                <strong>Safety Rule Detection</strong>
                <span>Active</span>
              </div>

              <div className="admin-info-row">
                <strong>Real-time Monitoring</strong>
                <span>Active</span>
              </div>
            </section>
          </>
        )}

        {/* ADMIN */}
        {activePage === "admin" && (
          <>
            <section className="welcome">
              <div>
                <h2>👤 Administrator Overview</h2>
                <p>
                  Overview of monitoring activity and safety performance
                </p>
              </div>
            </section>

            <section className="stats">
              <StatCard
                title="Total Records"
                value={loadingHistory ? "..." : history.length}
              />
              <StatCard
                title="Safe Messages"
                value={analytics.safe_messages}
                color="green"
              />
              <StatCard
                title="Unsafe Messages"
                value={analytics.unsafe_messages}
                color="red"
              />
            </section>

            <section className="stats">
              <StatCard
                title="Safety Violations"
                value={analytics.total_alerts}
                color="red"
              />
              <StatCard
                title="Safety Rate"
                value={`${analytics.safety_rate}%`}
                color="green"
              />
              <StatCard
                title="System Status"
                value="Active"
                color="green"
              />
            </section>

            <section className="activity">
              <h2>Management</h2>

              <div className="admin-info-row">
                <strong>Total Messages Monitored</strong>
                <span>{analytics.total_messages}</span>
              </div>

              <div className="admin-info-row">
                <strong>Detected Safety Violations</strong>
                <span>{analytics.total_alerts}</span>
              </div>

              <div className="admin-info-row">
                <strong>Current Monitoring Session</strong>
                <span>{messages.length} Messages</span>
              </div>

              <div className="admin-actions">
                <button onClick={() => setActivePage("history")}>
                  📚 View All Records
                </button>

                <button
                  className="clear-button"
                  onClick={() => setActivePage("dashboard")}
                >
                  Back to Dashboard
                </button>
              </div>
            </section>
          </>
        )}

      </main>
    </div>
  );
}

export default App;
