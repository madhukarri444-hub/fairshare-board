import React, { useEffect, useMemo, useState } from "react";
import "./index.css";

const GITHUB_URL = "https://github.com/madhukarri444-hub";
const STORAGE_KEY = "fairshare_board_v3";

const SEED_DATA = {
  activeProjectId: "proj-1",
  projects: [
    {
      id: "proj-1",
      name: "SHORE 5th Edition – Capstone",
      description: "Transparent contribution ledger with peer-verified effort points.",
      members: ["Madhu", "Hemanth", "Sainagesh", "Pavanganesh"],
      feedback: [
        {
          id: "fb-1",
          target: "Madhu",
          note: "Clear API docs and fast PR reviews.",
          votes: 2,
          at: "Dec 18, 02:20 PM",
        },
        {
          id: "fb-2",
          target: "Hemanth",
          note: "UI wireframes helped everyone align quickly.",
          votes: 1,
          at: "Dec 18, 04:05 PM",
        },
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
            "Dec 18, 01:00 PM — Created by Madhu (25 pts)",
            "Dec 18, 01:10 PM — Claimed by Madhu",
            "Dec 18, 02:00 PM — Proof submitted",
            "Dec 18, 02:30 PM — Peer verified (quorum met)",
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
            "Dec 18, 01:15 PM — Created (20 pts)",
            "Dec 18, 01:20 PM — Claimed by Hemanth",
            "Dec 18, 03:40 PM — Proof submitted",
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
            "Dec 18, 01:30 PM — Created (20 pts)",
            "Dec 18, 01:45 PM — Claimed by Sainagesh",
            "Dec 18, 04:10 PM — Disputed by Pavanganesh",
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
          timeline: ["Dec 18, 02:00 PM — Task posted (15 pts)"],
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

function safeUrl(value) {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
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
  const [searchQuery, setSearchQuery] = useState("");
  const [tab, setTab] = useState("board"); // board | timeline | feedback
  const [banner, setBanner] = useState("");

  // Project & member forms
  const [newProjectName, setNewProjectName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [newMember, setNewMember] = useState("");

  // Task creation & editing
  const [taskTitle, setTaskTitle] = useState("");
  const [taskCategory, setTaskCategory] = useState("Engineering");
  const [taskPoints, setTaskPoints] = useState(15);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: "", category: "Engineering", points: 10 });

  // Action drafts
  const [proofDrafts, setProofDrafts] = useState({});
  const [disputeDrafts, setDisputeDrafts] = useState({});
  const [feedbackTarget, setFeedbackTarget] = useState("Madhu");
  const [feedbackNote, setFeedbackNote] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      setBanner("Storage quota reached — changes remain active in this session.");
    }
  }, [store]);

  const project = useMemo(
    () => store.projects.find((p) => p.id === store.activeProjectId) || store.projects[0],
    [store]
  );

  useEffect(() => {
    if (!project) return;
    if (!project.members.includes(activeUser)) {
      setActiveUser(project.members[0] || "Member");
    }
    if (!project.members.includes(feedbackTarget)) {
      setFeedbackTarget(project.members[0] || "Member");
    }
    setRenameValue(project.name);
  }, [project, activeUser, feedbackTarget]);

  const notify = (msg) => {
    setBanner(msg);
  };

  const updateProject = (updater) => {
    setStore((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === project.id ? updater(p) : p)),
    }));
  };

  const createProject = (e) => {
    e.preventDefault();
    const name = newProjectName.trim();
    if (!name) return notify("Enter a project name first.");
    const id = `proj-${Date.now()}`;
    const starterMembers = [activeUser || "Madhu"];
    const nextProj = {
      id,
      name,
      description: "Peer-verified contribution workspace.",
      members: starterMembers,
      feedback: [],
      tasks: [],
    };
    setStore((prev) => ({
      activeProjectId: id,
      projects: [...prev.projects, nextProj],
    }));
    setNewProjectName("");
    setEditingTaskId(null);
    notify(`Created project "${name}".`);
  };

  const saveProjectRename = () => {
    const clean = renameValue.trim();
    if (!clean) return notify("Project name cannot be empty.");
    updateProject((p) => ({ ...p, name: clean }));
    setIsRenaming(false);
    notify(`Renamed project to "${clean}".`);
  };

  const deleteProject = () => {
    if (store.projects.length <= 1) {
      return notify("At least one project must remain.");
    }
    const remaining = store.projects.filter((p) => p.id !== project.id);
    setStore({
      activeProjectId: remaining[0].id,
      projects: remaining,
    });
    setEditingTaskId(null);
    notify(`Deleted "${project.name}".`);
  };

  const addMember = (e) => {
    e.preventDefault();
    const clean = newMember.trim();
    if (!clean) return notify("Enter a teammate name.");
    if (project.members.includes(clean)) return notify(`${clean} is already on this team.`);
    updateProject((p) => ({ ...p, members: [...p.members, clean] }));
    setNewMember("");
    notify(`Added ${clean} to the team.`);
  };

  const removeMember = (memberName) => {
    if (project.members.length <= 1) {
      return notify("Keep at least one member in the project.");
    }
    updateProject((p) => ({
      ...p,
      members: p.members.filter((m) => m !== memberName),
      tasks: p.tasks.map((t) =>
        t.owner === memberName
          ? {
              ...t,
              owner: null,
              status: t.status === "confirmed" ? "confirmed" : "open",
              confirmations: t.confirmations.filter((c) => c !== memberName),
              timeline: [...t.timeline, `${nowLabel()} — Unassigned (removed member ${memberName})`],
            }
          : { ...t, confirmations: t.confirmations.filter((c) => c !== memberName) }
      ),
    }));
    notify(`Removed ${memberName} and unassigned open tasks.`);
  };

  const createTask = (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return notify("Enter a task title.");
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
      timeline: [`${nowLabel()} — Created by ${activeUser} (${pts} pts)`],
    };
    updateProject((p) => ({ ...p, tasks: [task, ...p.tasks] }));
    setTaskTitle("");
    setTaskPoints(15);
    notify("Task added to board.");
  };

  const startEditTask = (task) => {
    setEditingTaskId(task.id);
    setEditDraft({ title: task.title, category: task.category, points: task.points });
  };

  const saveEditTask = (taskId) => {
    const cleanTitle = editDraft.title.trim();
    if (!cleanTitle) return notify("Task title cannot be empty.");
    const pts = Math.max(1, Math.min(100, Number(editDraft.points) || 10));
    updateProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              title: cleanTitle,
              category: editDraft.category,
              points: pts,
              timeline: [...t.timeline, `${nowLabel()} — Edited by ${activeUser} (${pts} pts)`],
            }
          : t
      ),
    }));
    setEditingTaskId(null);
    notify("Task updated.");
  };

  const deleteTask = (taskId) => {
    updateProject((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== taskId) }));
    if (editingTaskId === taskId) setEditingTaskId(null);
    notify("Task removed.");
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
              timeline: [...t.timeline, `${nowLabel()} — Claimed by ${activeUser}`],
            }
          : t
      ),
    }));
    notify(`Claimed task as ${activeUser}.`);
  };

  const releaseTask = (taskId) => {
    updateProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              owner: null,
              status: "open",
              confirmations: [],
              disputeReason: "",
              timeline: [...t.timeline, `${nowLabel()} — Released by ${activeUser}`],
            }
          : t
      ),
    }));
    notify("Task returned to open pool.");
  };

  const submitProof = (taskId) => {
    const proof = (proofDrafts[taskId] || "").trim();
    if (!proof) return notify("Paste a PR URL, commit hash, or proof note first.");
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
              timeline: [...t.timeline, `${nowLabel()} — Proof submitted by ${t.owner}`],
            }
          : t
      ),
    }));
    setProofDrafts((d) => ({ ...d, [taskId]: "" }));
    notify("Proof submitted for peer verification.");
  };

  const requiredQuorum = Math.max(1, Math.min(2, project.members.length - 1));

  const confirmWork = (taskId) => {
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
              ? `${nowLabel()} — Verified by ${activeUser} (${confirmations.length}/${requiredQuorum}) — points locked`
              : `${nowLabel()} — Peer check by ${activeUser} (${confirmations.length}/${requiredQuorum})`,
          ],
        };
      }),
    }));
    notify("Peer confirmation recorded.");
  };

  const raiseDispute = (taskId) => {
    const reason = (disputeDrafts[taskId] || "").trim();
    if (!reason) return notify("Enter a dispute reason before raising.");
    updateProject((p) => ({
      ...p,
      tasks: p.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: "disputed",
              disputeReason: reason,
              timeline: [...t.timeline, `${nowLabel()} — Disputed by ${activeUser}: ${reason}`],
            }
          : t
      ),
    }));
    setDisputeDrafts((d) => ({ ...d, [taskId]: "" }));
    notify("Dispute logged for team resolution.");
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
              confirmations: decision === "approve" ? [activeUser] : [],
              timeline: [
                ...t.timeline,
                decision === "approve"
                  ? `${nowLabel()} — Resolved by ${activeUser}: approved & points awarded`
                  : `${nowLabel()} — Resolved by ${activeUser}: reopened for rework`,
              ],
            }
          : t
      ),
    }));
    notify(decision === "approve" ? "Dispute approved and points locked." : "Task reopened.");
  };

  const submitFeedback = (e) => {
    e.preventDefault();
    if (!feedbackNote.trim()) return notify("Write feedback before posting.");
    const item = {
      id: `fb-${Date.now()}`,
      target: feedbackTarget,
      note: feedbackNote.trim(),
      votes: 0,
      at: nowLabel(),
    };
    updateProject((p) => ({ ...p, feedback: [item, ...p.feedback] }));
    setFeedbackNote("");
    notify("Anonymous feedback posted.");
  };

  const voteFeedback = (fbId) => {
    updateProject((p) => ({
      ...p,
      feedback: p.feedback.map((f) => (f.id === fbId ? { ...f, votes: f.votes + 1 } : f)),
    }));
  };

  const deleteFeedback = (fbId) => {
    updateProject((p) => ({
      ...p,
      feedback: p.feedback.filter((f) => f.id !== fbId),
    }));
    notify("Feedback removed.");
  };

  const resetDemo = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setStore(SEED_DATA);
    setActiveUser("Madhu");
    setFilterStatus("all");
    setSearchQuery("");
    setEditingTaskId(null);
    setTab("board");
    notify("Demo reset to initial SHORE dataset.");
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
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-fairshare-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("CSV report downloaded.");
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

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return project.tasks.filter((t) => {
      const statusOk = filterStatus === "all" || t.status === filterStatus;
      const searchOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.owner || "").toLowerCase().includes(q);
      return statusOk && searchOk;
    });
  }, [project.tasks, filterStatus, searchQuery]);

  const combinedTimeline = useMemo(() => {
    const entries = [];
    project.tasks.forEach((t) => {
      t.timeline.forEach((msg, idx) => {
        entries.push({ key: `${t.id}-${idx}`, task: t.title, status: t.status, msg });
      });
    });
    return entries.reverse();
  }, [project.tasks]);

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
            onChange={(e) => {
              setStore((prev) => ({ ...prev, activeProjectId: e.target.value }));
              setEditingTaskId(null);
            }}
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

          <button className="fs-btn" onClick={exportCsv}>
            Export CSV
          </button>
          <a className="fs-btn fs-btn-primary" href={GITHUB_URL} target="_blank" rel="noreferrer">
            GitHub ↗
          </a>
        </div>
      </header>

      {banner && (
        <div className="fs-toast" role="status">
          <span>{banner}</span>
          <button type="button" onClick={() => setBanner("")} aria-label="Dismiss notice">
            ×
          </button>
        </div>
      )}

      <main className="fs-main">
        {/* Project Header Controls */}
        <section className="fs-card fs-project-bar">
          {isRenaming ? (
            <div className="fs-inline-action">
              <input
                className="fs-input"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
              />
              <button className="fs-btn fs-btn-primary" onClick={saveProjectRename}>
                Save Name
              </button>
              <button className="fs-btn" onClick={() => setIsRenaming(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <div>
              <strong>{project.name}</strong>
              <p className="fs-muted">{project.description}</p>
            </div>
          )}
          <div className="fs-task-actions">
            {!isRenaming && (
              <button className="fs-btn" onClick={() => setIsRenaming(true)}>
                Rename
              </button>
            )}
            <button
              className="fs-btn fs-btn-warn"
              onClick={deleteProject}
              disabled={store.projects.length <= 1}
            >
              Delete Project
            </button>
          </div>
        </section>

        {/* Top Metrics */}
        <section className="fs-kpi-grid">
          <div className="fs-card">
            <span className="fs-label">Verified Points</span>
            <strong className="fs-kpi">{analytics.totalVerified} pts</strong>
            <small>
              Quorum: {requiredQuorum} peer{requiredQuorum > 1 ? "s" : ""}
            </small>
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
            significantly from the team average ({analytics.avg.toFixed(1)} pts).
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
                  <div className="fs-member-meta">
                    <span className="fs-pill">{v} pts</span>
                    {project.members.length > 1 && (
                      <button
                        type="button"
                        className="fs-link-btn"
                        onClick={() => removeMember(m)}
                        title={`Remove ${m}`}
                      >
                        Remove
                      </button>
                    )}
                  </div>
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
                <button className="fs-btn" type="submit">
                  + Member
                </button>
              </form>

              <form className="fs-card fs-form-row" onSubmit={createProject}>
                <input
                  className="fs-input"
                  placeholder="Create new project"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                />
                <button className="fs-btn" type="submit">
                  + Project
                </button>
              </form>
            </section>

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
              <input
                className="fs-input fs-search"
                placeholder="Search task, owner, or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <section className="fs-task-list">
              {filteredTasks.length === 0 && (
                <div className="fs-card fs-empty">No tasks match this filter or search.</div>
              )}

              {filteredTasks.map((t) => {
                const clickableProof = safeUrl(t.proof || "");
                const alreadyConfirmed = t.confirmations.includes(activeUser);
                const isEditing = editingTaskId === t.id;

                return (
                  <article key={t.id} className="fs-card fs-task-card">
                    {isEditing ? (
                      <div className="fs-form-row">
                        <input
                          className="fs-input"
                          value={editDraft.title}
                          onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                        />
                        <select
                          className="fs-select"
                          value={editDraft.category}
                          onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}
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
                          value={editDraft.points}
                          onChange={(e) => setEditDraft({ ...editDraft, points: e.target.value })}
                        />
                        <button className="fs-btn fs-btn-primary" onClick={() => saveEditTask(t.id)}>
                          Save
                        </button>
                        <button className="fs-btn" onClick={() => setEditingTaskId(null)}>
                          Cancel
                        </button>
                      </div>
                    ) : (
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
                          <div className="fs-mini-actions">
                            <button className="fs-link-btn" onClick={() => startEditTask(t)}>
                              Edit
                            </button>
                            <button className="fs-link-btn danger" onClick={() => deleteTask(t.id)}>
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {t.proof && (
                      <div className="fs-proof">
                        <strong>Proof:</strong>{" "}
                        {clickableProof ? (
                          <a href={clickableProof} target="_blank" rel="noreferrer">
                            {t.proof}
                          </a>
                        ) : (
                          t.proof
                        )}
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
                        <>
                          <div className="fs-inline-action">
                            <input
                              className="fs-input"
                              placeholder="Paste PR URL, commit hash, or proof note"
                              value={proofDrafts[t.id] || ""}
                              onChange={(e) =>
                                setProofDrafts({ ...proofDrafts, [t.id]: e.target.value })
                              }
                            />
                            <button className="fs-btn fs-btn-primary" onClick={() => submitProof(t.id)}>
                              Submit Proof
                            </button>
                          </div>
                          <button className="fs-btn" onClick={() => releaseTask(t.id)}>
                            Release Task
                          </button>
                        </>
                      )}

                      {t.owner && t.owner !== activeUser && t.status === "pending_review" && (
                        <button
                          className="fs-btn fs-btn-success"
                          disabled={alreadyConfirmed}
                          onClick={() => confirmWork(t.id)}
                        >
                          {alreadyConfirmed ? "Verified by You" : "Confirm Work"} (
                          {t.confirmations.length}/{requiredQuorum})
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
                );
              })}
            </section>
          </>
        )}

        {tab === "timeline" && (
          <section className="fs-card fs-timeline">
            <h2>Contribution Audit Timeline</h2>
            {combinedTimeline.length === 0 ? (
              <p className="fs-muted">No activity recorded yet.</p>
            ) : (
              combinedTimeline.map((item) => (
                <div key={item.key} className="fs-timeline-item">
                  <span className={`fs-dot fs-status-${item.status}`} />
                  <div>
                    <strong>{item.task}</strong>
                    <p>{item.msg}</p>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {tab === "feedback" && (
          <section className="fs-card fs-feedback">
            <h2>Anonymous Peer Feedback</h2>
            <p className="fs-muted">
              Feedback is stored without sender identity to encourage honest collaboration.
            </p>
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
              {project.feedback.length === 0 && (
                <p className="fs-muted">No anonymous feedback entries yet.</p>
              )}
              {project.feedback.map((f) => (
                <div key={f.id} className="fs-feedback-item">
                  <div className="fs-member-head">
                    <strong>To: {f.target}</strong>
                    <div className="fs-member-meta">
                      <small>{f.at}</small>
                      <button className="fs-link-btn" onClick={() => voteFeedback(f.id)}>
                        Helpful ({f.votes})
                      </button>
                      <button className="fs-link-btn danger" onClick={() => deleteFeedback(f.id)}>
                        Remove
                      </button>
                    </div>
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