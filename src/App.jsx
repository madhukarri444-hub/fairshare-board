import React, { useEffect, useMemo, useState } from "react";
import "./index.css";

const GITHUB_URL = "https://github.com/madhukarri444-hub";
const STORAGE_KEY = "fairshare_board_v2";

const SEED_DATA = {
  activeProjectId: "proj-1",
  projects: [
    {
      id: "proj-1",
      name: "SHORE 5th Edition – Capstone",
      description: "Transparent contribution ledger with peer-verified effort points.",
      members: ["Madhu", "Hemanth", "Sainagesh", "Pavanganesh"],
      feedback: [
        { id: "fb-1", target: "Madhu", note: "Clear API docs and fast PR reviews.", at: "2026-12-18 14:20" },
        { id: "fb-2", target: "Hemanth", note: "UI wireframes helped everyone align quickly.", at: "2026-12-18 16:05" },
      ],
      tasks: [
        {
          id: "t-1",
          title: "Backend Schema & JWT Auth",
          category: "Engineering",
          points: 25,
          owner: "Madhu",
          proof: "https://github.com/madhukarri444-hub/fairshare-board/pull/12",
          status: "confirmed",
          confirmations: ["Hemanth", "Sainagesh"],
          disputeReason: "",
          timeline: [
            "Task created by Madhu (25 pts)",
            "Claimed by Madhu",
            "Proof submitted (PR #12)",
            "Peer verified by Hemanth & Sainagesh — points locked",
          ],
        },
        {
          id: "t-2",
          title: "Interactive Dashboard & Responsive CSS",
          category: "Design",
          points: 20,
          owner: "Hemanth",
          proof: "https://figma.com/file/fairshare-ui-v2",
          status: "pending_review",
          confirmations: ["Madhu"],
          disputeReason: "",
          timeline: [
            "Task created (20 pts)",
            "Claimed by Hemanth",
            "Proof submitted — awaiting 1 more peer verification",
          ],
        },
        {
          id: "t-3",
          title: "Load Testing & Edge-Case Benchmarks",
          category: "QA",
          points: 20,
          owner: "Sainagesh",
          proof: "Locust report v1 (local run)",
          status: "disputed",
          confirmations: [],
          disputeReason: "Run did not include seeded multi-user concurrency data.",
          timeline: [
            "Task created (20 pts)",
            "Claimed by Sainagesh",
            "Proof submitted",
            "Disputed by Pavanganesh: Run did not include seeded multi-user concurrency data.",
          ],
        },
        {
          id: "t-4",
          title: "CI/CD Pipeline & Vercel Deployment",
          category: "DevOps",
          points: 15,
          owner: null,
          proof: "",
          status: "open",
          confirmations: [],
          disputeReason: "",
          timeline: ["Task posted (15 pts) — open for claiming"],
        },
      ],
    },
  ],
};

function nowLabel() {
  return new Date().toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function App() {
  const [store, setStore] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : SEED_DATA;
    } catch {
      return SEED_DATA;
    }
  });

  const [activeUser, setActiveUser] = useState("Madhu");
  const [filterStatus, setFilterStatus] = useState("all");
  const [tab, setTab] = useState("board"); // board | timeline | feedback

  // Forms
  const [newProjectName, setNewProjectName] = useState("");
  const [newMember, setNewMember] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState("Engineering");
  const [taskPoints, setTaskPoints] = useState(15);

  const [proofDrafts, setProofDrafts] = useState({});
  const [disputeDrafts, setDisputeDrafts] = useState({});
  const [feedbackTarget, setFeedbackTarget] = useState("Madhu");
  const [feedbackNote, setFeedbackNote] = useState("");

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }, [store]);

  const project = useMemo(
    () => store.projects.find((p) => p.id === store.activeProjectId) || store.projects[0],
    [store]
  );

  useEffect(() => {
    if (project && !project.members.includes(activeUser)) {
      setActiveUser(project.members[0] || "Member");
    }
    if (project && !project.members.includes(feedbackTarget)) {
      setFeedbackTarget(project.members[0] || "Member");
    }
  }, [project, activeUser, feedbackTarget]);

  const updateProject = (updater) => {
    setStore((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === project.id ? updater(p) : p)),
    }));
  };

  const createProject = (e) => {
    e.preventDefault();
    const name = newProjectName.trim();
    if (!name) return;
    const id = `proj-${Date.now()}`;
    const nextProj = {
      id,
      name,
      description: "New FairShare workspace",
      members: [activeUser || "Madhu"],
      feedback: [],
      tasks: [],
    };
    setStore((prev) => ({
      activeProjectId: id,
      projects: [...prev.projects, nextProj],
    }));
    setNewProjectName("");
  };

  const addMember = (e) => {
    e.preventDefault();
    const clean = newMember.trim();
    if (!clean || project.members.includes(clean)) return;
    updateProject((p) => ({ ...p, members: [...p.members, clean] }));
    setNewMember("");
  };

  const createTask = (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const pts = Math.max(1, Math.min(100, Number(taskPoints) || 10));
    const task = {
      id: `t-${Date.now()}`,
      title: taskTitle.trim(),
      category: taskCategory,
      points: pts,
      owner: null,
      proof: "",
      status: "open",
      confirmations: [],
      disputeReason: "",
      timeline: [`[${nowLabel()}] Created by ${activeUser} (${pts} pts)`],
    };
    updateProject((p) => ({ ...p, tasks: [task, ...p.tasks] }));
    setTaskTitle("");
    setTaskPoints(15);
  };

  const claimTask = (taskId) => {
    updateProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              owner: activeUser,
              status: "open",
              timeline: [...t.timeline, `[${nowLabel()}] Claimed by ${activeUser}`],
            }
          : t
      ),
    }));
  };

  const submitProof = (taskId) => {
    const proof = (proofDrafts[taskId] || "").trim();
    if (!proof) return;
    updateProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              proof,
              status: "pending_review",
              confirmations: [],
              disputeReason: "",
              timeline: [...t.timeline, `[${nowLabel()}] Proof submitted by ${t.owner}`],
            }
          : t
      ),
    }));
    setProofDrafts((d) => ({ ...d, [taskId]: "" }));
  };

  const confirmWork = (taskId) => {
    const requiredQuorum = Math.max(1, Math.min(2, project.members.length - 1));
    updateProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) => {
        if (t.id !== taskId || t.owner === activeUser) return t;
        const confirmations = t.confirmations.includes(activeUser)
          ? t.confirmations
          : [...t.confirmations, activeUser];
        const done = confirmations.length >= requiredQuorum;
        return {
          ...t,
          confirmations,
          status: done ? "confirmed" : "pending_review",
          timeline: [
            ...t.timeline,
            done
              ? `[${nowLabel()}] Verified by ${activeUser} (${confirmations.length}/${requiredQuorum}) — points locked`
              : `[${nowLabel()}] Peer check by ${activeUser} (${confirmations.length}/${requiredQuorum})`,
          ],
        };
      }),
    }));
  };

  const raiseDispute = (taskId) => {
    const reason = (disputeDrafts[taskId] || "Proof incomplete or needs clarification").trim();
    updateProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: "disputed",
              disputeReason: reason,
              timeline: [...t.timeline, `[${nowLabel()}] Disputed by ${activeUser}: ${reason}`],
            }
          : t
      ),
    }));
    setDisputeDrafts((d) => ({ ...d, [taskId]: "" }));
  };

  const resolveDispute = (taskId, decision) => {
    updateProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: decision === "approve" ? "confirmed" : "open",
              disputeReason: "",
              timeline: [
                ...t.timeline,
                decision === "approve"
                  ? `[${nowLabel()}] Dispute resolved by ${activeUser}: approved & points awarded`
                  : `[${nowLabel()}] Dispute resolved by ${activeUser}: reopened for rework`,
              ],
            }
          : t
      ),
    }));
  };

  const submitFeedback = (e) => {
    e.preventDefault();
    if (!feedbackNote.trim()) return;
    const item = {
      id: `fb-${Date.now()}`,
      target: feedbackTarget,
      note: feedbackNote.trim(),
      at: nowLabel(),
    };
    updateProject((p) => ({ ...p, feedback: [item, ...p.feedback] }));
    setFeedbackNote("");
  };

  const resetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setStore(SEED_DATA);
  };

  const exportCsv = () => {
    const rows = [
      ["Project", "Task", "Category", "Owner", "Points", "Status", "Peer Confirmations", "Proof", "Dispute Reason"],
      ...project.tasks.map((t) => [
        project.name,
        t.title,
        t.category,
        t.owner || "Unclaimed",
        t.points,
        t.status,
        t.confirmations.join(" | "),
        t.proof,
        t.disputeReason,
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, "-")}-fairshare-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const analytics = useMemo(() => {
    const verified = Object.fromEntries(project.members.map((m) => [m, 0]));
    const pending = Object.fromEntries(project.members.map((m) => [m, 0]));
    project.tasks.forEach((t) => {
      if (!t.owner) return;
      if (t.status === "confirmed") verified[t.owner] = (verified[t.owner] || 0) + t.points;
      if (t.status === "pending_review") pending[t.owner] = (pending[t.owner] || 0) + t.points;
    });
    const totalVerified = Object.values(verified).reduce((a, b) => a + b, 0);
    const avg = project.members.length ? totalVerified / project.members.length : 0;
    const maxPts = Math.max(1, ...Object.values(verified));
    const imbalanced = project.members.filter(
      (m) => totalVerified > 0 && Math.abs((verified[m] || 0) - avg) > avg * 0.5
    );
    const fairnessScore =
      totalVerified === 0
        ? 100
        : Math.max(0, Math.round(100 - (imbalanced.length / project.members.length) * 45));
    return { verified, pending, totalVerified, avg, maxPts, imbalanced, fairnessScore };
  }, [project]);

  const filteredTasks = useMemo(
    () =>
      filterStatus === "all"
        ? project.tasks
        : project.tasks.filter((t) => t.status === filterStatus),
    [project.tasks, filterStatus]
  );

  const combinedTimeline = useMemo(() => {
    const entries = [];
    project.tasks.forEach((t) => {
      t.timeline.forEach((msg, idx) => {
        entries.push({ key: `${t.id}-${idx}`, task: t.title, status: t.status, msg });
      });
    });
    return entries.reverse();
  }, [project.tasks]);

  const requiredQuorum = Math.max(1, Math.min(2, project.members.length - 1));

  return (
    <div className="fs-shell">
      <header className="fs-nav">
        <div className="fs-brand">
          <div className="fs-logo">FS</div>
          <div>
            <h1>FairShare Board</h1>
            <p className="fs-subtitle">Verified Group Contribution Tracker</p>
          </div>
        </div>

        <div className="fs-nav-actions">
          <select
            className="fs-select"
            value={project.id}
            onChange={(e) => setStore((prev) => ({ ...prev, activeProjectId: e.target.value }))}
          >
            {store.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            className="fs-select"
            value={activeUser}
            onChange={(e) => setActiveUser(e.target.value)}
            title="Switch active team member"
          >
            {project.members.map((m) => (
              <option key={m} value={m}>
                Acting as: {m}
              </option>
            ))}
          </select>

          <button className="fs-btn" onClick={exportCsv}>Export CSV</button>
          <a className="fs-btn fs-btn-primary" href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
        </div>
      </header>

      <main className="fs-main">
        {/* Top Metrics */}
        <section className="fs-kpi-grid">
          <div className="fs-card">
            <span className="fs-label">Verified Points</span>
            <strong className="fs-kpi">{analytics.totalVerified} pts</strong>
            <small>Quorum required: {requiredQuorum} peer{requiredQuorum > 1 ? "s" : ""}</small>
          </div>
          <div className="fs-card">
            <span className="fs-label">Fairness Score</span>
            <strong className="fs-kpi">{analytics.fairnessScore}%</strong>
            <small>{analytics.imbalanced.length ? "Imbalance detected" : "Balanced workload"}</small>
          </div>
          <div className="fs-card">
            <span className="fs-label">Active Tasks</span>
            <strong className="fs-kpi">{project.tasks.length}</strong>
            <small>
              {project.tasks.filter((t) => t.status === "disputed").length} disputed ·{" "}
              {project.tasks.filter((t) => t.status === "pending_review").length} in review
            </small>
          </div>
          <div className="fs-card">
            <span className="fs-label">Team Size</span>
            <strong className="fs-kpi">{project.members.length}</strong>
            <small>Avg: {analytics.avg.toFixed(1)} verified pts</small>
          </div>
        </section>

        {analytics.imbalanced.length > 0 && (
          <div className="fs-alert">
            <strong>Workload Imbalance Alert:</strong> {analytics.imbalanced.join(", ")} deviate
            significantly from the team average ({analytics.avg.toFixed(1)} pts). Consider assigning
            the next unclaimed tasks to restore balance.
          </div>
        )}

        {/* Member Contribution Dashboard */}
        <section className="fs-member-grid">
          {project.members.map((m) => {
            const v = analytics.verified[m] || 0;
            const p = analytics.pending[m] || 0;
            const pct = Math.round((v / analytics.maxPts) * 100);
            return (
              <div key={m} className="fs-card fs-member-card">
                <div className="fs-member-head">
                  <strong>{m}</strong>
                  <span className="fs-pill">{v} pts</span>
                </div>
                <div className="fs-bar-bg">
                  <div className="fs-bar-fill" style={{ width: `${pct}%` }} />
                </div>
                <small>{p > 0 ? `+${p} pts pending peer review` : "No pending points"}</small>
              </div>
            );
          })}
        </section>

        {/* Tabs */}
        <div className="fs-tabs">
          <button className={tab === "board" ? "active" : ""} onClick={() => setTab("board")}>
            Task Board
          </button>
          <button className={tab === "timeline" ? "active" : ""} onClick={() => setTab("timeline")}>
            Contribution Timeline
          </button>
          <button className={tab === "feedback" ? "active" : ""} onClick={() => setTab("feedback")}>
            Anonymous Feedback
          </button>
          <button className="fs-reset" onClick={resetDemo}>
            Reset Demo
          </button>
        </div>

        {tab === "board" && (
          <>
            {/* Quick Creation Bar */}
            <section className="fs-forms-grid">
              <form className="fs-card fs-form-row" onSubmit={createTask}>
                <input
                  className="fs-input"
                  placeholder="New task title (e.g., Unit Tests)"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                />
                <select
                  className="fs-select"
                  value={taskCategory}
                  onChange={(e) => setTaskCategory(e.target.value)}
                >
                  <option>Engineering</option>
                  <option>Design</option>
                  <option>QA</option>
                  <option>DevOps</option>
                  <option>Docs</option>
                </select>
                <input
                  className="fs-input fs-pts"
                  type="number"
                  min={1}
                  max={100}
                  value={taskPoints}
                  onChange={(e) => setTaskPoints(e.target.value)}
                />
                <button className="fs-btn fs-btn-primary" type="submit">
                  + Task
                </button>
              </form>

              <form className="fs-card fs-form-row" onSubmit={addMember}>
                <input
                  className="fs-input"
                  placeholder="Add teammate name"
                  value={newMember}
                  onChange={(e) => setNewMember(e.target.value)}
                />
                <button className="fs-btn" type="submit">+ Member</button>
              </form>

              <form className="fs-card fs-form-row" onSubmit={createProject}>
                <input
                  className="fs-input"
                  placeholder="Create new project"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                />
                <button className="fs-btn" type="submit">+ Project</button>
              </form>
            </section>

            {/* Status Filter */}
            <div className="fs-filter-row">
              {["all", "open", "pending_review", "disputed", "confirmed"].map((st) => (
                <button
                  key={st}
                  className={`fs-chip ${filterStatus === st ? "active" : ""}`}
                  onClick={() => setFilterStatus(st)}
                >
                  {st.replace("_", " ")}
                </button>
              ))}
            </div>

            {/* Tasks */}
            <section className="fs-task-list">
              {filteredTasks.length === 0 && (
                <div className="fs-card fs-empty">No tasks match this filter yet.</div>
              )}
              {filteredTasks.map((t) => (
                <article key={t.id} className="fs-card fs-task-card">
                  <div className="fs-task-top">
                    <div>
                      <span className={`fs-status fs-status-${t.status}`}>
                        {t.status.replace("_", " ")}
                      </span>
                      <span className="fs-cat">{t.category}</span>
                      <h3>{t.title}</h3>
                    </div>
                    <div className="fs-task-meta">
                      <strong>{t.points} pts</strong>
                      <span>Owner: {t.owner || "Unclaimed"}</span>
                    </div>
                  </div>

                  {t.proof && (
                    <div className="fs-proof">
                      <strong>Proof:</strong> {t.proof}
                    </div>
                  )}

                  {t.disputeReason && (
                    <div className="fs-dispute-box">
                      <strong>Dispute Raised:</strong> {t.disputeReason}
                    </div>
                  )}

                  <div className="fs-task-actions">
                    {!t.owner && (
                      <button className="fs-btn fs-btn-primary" onClick={() => claimTask(t.id)}>
                        Claim Task as {activeUser}
                      </button>
                    )}

                    {t.owner === activeUser && t.status !== "confirmed" && (
                      <div className="fs-inline-action">
                        <input
                          className="fs-input"
                          placeholder="Paste PR link, commit hash, or proof note"
                          value={proofDrafts[t.id] || ""}
                          onChange={(e) => setProofDrafts({ ...proofDrafts, [t.id]: e.target.value })}
                        />
                        <button className="fs-btn fs-btn-primary" onClick={() => submitProof(t.id)}>
                          Submit Proof
                        </button>
                      </div>
                    )}

                    {t.owner && t.owner !== activeUser && t.status === "pending_review" && (
                      <button className="fs-btn fs-btn-success" onClick={() => confirmWork(t.id)}>
                        Confirm Work ({t.confirmations.length}/{requiredQuorum})
                      </button>
                    )}

                    {t.owner && t.status !== "disputed" && (
                      <div className="fs-inline-action">
                        <input
                          className="fs-input"
                          placeholder="Raise dispute reason..."
                          value={disputeDrafts[t.id] || ""}
                          onChange={(e) =>
                            setDisputeDrafts({ ...disputeDrafts, [t.id]: e.target.value })
                          }
                        />
                        <button className="fs-btn fs-btn-warn" onClick={() => raiseDispute(t.id)}>
                          Dispute
                        </button>
                      </div>
                    )}

                    {t.status === "disputed" && (
                      <>
                        <button
                          className="fs-btn fs-btn-success"
                          onClick={() => resolveDispute(t.id, "approve")}
                        >
                          Resolve: Approve Points
                        </button>
                        <button
                          className="fs-btn fs-btn-warn"
                          onClick={() => resolveDispute(t.id, "reopen")}
                        >
                          Resolve: Reopen Task
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </section>
          </>
        )}

        {tab === "timeline" && (
          <section className="fs-card fs-timeline">
            <h2>Contribution Audit Timeline</h2>
            {combinedTimeline.map((item) => (
              <div key={item.key} className="fs-timeline-item">
                <span className={`fs-dot fs-status-${item.status}`} />
                <div>
                  <strong>{item.task}</strong>
                  <p>{item.msg}</p>
                </div>
              </div>
            ))}
          </section>
        )}

        {tab === "feedback" && (
          <section className="fs-card fs-feedback">
            <h2>Anonymous Peer Feedback</h2>
            <p className="fs-muted">Feedback is stored without sender identity to encourage honest collaboration.</p>
            <form className="fs-form-row" onSubmit={submitFeedback}>
              <select
                className="fs-select"
                value={feedbackTarget}
                onChange={(e) => setFeedbackTarget(e.target.value)}
              >
                {project.members.map((m) => (
                  <option key={m} value={m}>
                    For: {m}
                  </option>
                ))}
              </select>
              <input
                className="fs-input"
                placeholder="Write constructive anonymous feedback..."
                value={feedbackNote}
                onChange={(e) => setFeedbackNote(e.target.value)}
              />
              <button className="fs-btn fs-btn-primary" type="submit">
                Post Anonymously
              </button>
            </form>

            <div className="fs-feedback-list">
              {project.feedback.map((f) => (
                <div key={f.id} className="fs-feedback-item">
                  <div className="fs-member-head">
                    <strong>To: {f.target}</strong>
                    <small>{f.at}</small>
                  </div>
                  <p>{f.note}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="fs-footer">
        <span>FairShare Board · SHORE 5th Edition</span>
        <a href={GITHUB_URL} target="_blank" rel="noreferrer">
          Source Code: {GITHUB_URL}
        </a>
      </footer>
    </div>
  );
}