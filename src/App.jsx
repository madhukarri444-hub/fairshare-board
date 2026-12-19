import React, { useMemo, useState } from "react";

const GITHUB_URL = "https://github.com/madhukarri444-hub";

const INITIAL_MEMBERS = ["Madhu", "Hemanth", "Sainagesh", "Pavanganesh"];

const INITIAL_TASKS = [
  {
    id: 1,
    title: "API Schema & Auth Setup",
    points: 20,
    owner: "Madhu",
    proof: "https://github.com/madhukarri444-hub/fairshare-board/pull/1",
    status: "confirmed", // open | pending_review | disputed | confirmed
    confirmations: ["Hemanth", "Sainagesh"],
    disputeReason: "",
    timeline: ["Created project: SHORE Capstone", "Claimed by Madhu (20 pts)", "Confirmed by peers"],
  },
  {
    id: 2,
    title: "UI Wireframes & Dashboard",
    points: 15,
    owner: "Hemanth",
    proof: "Figma link submitted in PR #4",
    status: "pending_review",
    confirmations: ["Madhu"],
    disputeReason: "",
    timeline: ["Claimed by Hemanth (15 pts)", "Proof submitted"],
  },
  {
    id: 3,
    title: "Load Testing Scripts",
    points: 25,
    owner: "Sainagesh",
    proof: "Locust report attached",
    status: "disputed",
    confirmations: [],
    disputeReason: "Benchmarks ran locally without mock DB seed.",
    timeline: ["Claimed by Sainagesh (25 pts)", "Disputed by Pavanganesh"],
  },
  {
    id: 4,
    title: "Deployment & Docs",
    points: 10,
    owner: null,
    proof: "",
    status: "open",
    confirmations: [],
    disputeReason: "",
    timeline: ["Task posted (10 pts)"],
  },
];

export default function App() {
  const [projectName, setProjectName] = useState("SHORE Group Project");
  const [members, setMembers] = useState(INITIAL_MEMBERS);
  const [newMember, setNewMember] = useState("");
  const [activeUser, setActiveUser] = useState("Madhu");
  const [tasks, setTasks] = useState(INITIAL_TASKS);

  const [title, setTitle] = useState("");
  const [points, setPoints] = useState(15);
  const [proofInputs, setProofInputs] = useState({});
  const [disputeInputs, setDisputeInputs] = useState({});

  const addMember = (e) => {
    e.preventDefault();
    const clean = newMember.trim();
    if (!clean || members.includes(clean)) return;
    setMembers([...members, clean]);
    setNewMember("");
  };

  const addTask = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setTasks([
      ...tasks,
      {
        id: Date.now(),
        title: title.trim(),
        points: Number(points) || 10,
        owner: null,
        proof: "",
        status: "open",
        confirmations: [],
        disputeReason: "",
        timeline: [`Task created (${Number(points) || 10} pts)`],
      },
    ]);
    setTitle("");
    setPoints(15);
  };

  const claimTask = (id) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              owner: activeUser,
              status: "open",
              timeline: [...t.timeline, `Claimed by ${activeUser}`],
            }
          : t
      )
    );
  };

  const submitProof = (id) => {
    const proof = (proofInputs[id] || "").trim();
    if (!proof) return;
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              proof,
              status: "pending_review",
              confirmations: [],
              timeline: [...t.timeline, `Proof submitted by ${t.owner}`],
            }
          : t
      )
    );
  };

  const confirmTask = (id) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id || t.owner === activeUser) return t;
        const nextConfs = t.confirmations.includes(activeUser)
          ? t.confirmations
          : [...t.confirmations, activeUser];
        const needed = Math.max(1, Math.min(2, members.length - 1));
        const confirmed = nextConfs.length >= needed;
        return {
          ...t,
          confirmations: nextConfs,
          status: confirmed ? "confirmed" : "pending_review",
          timeline: [
            ...t.timeline,
            confirmed
              ? `Confirmed by ${activeUser} — points locked`
              : `Peer check by ${activeUser} (${nextConfs.length}/${needed})`,
          ],
        };
      })
    );
  };

  const raiseDispute = (id) => {
    const reason = (disputeInputs[id] || "Needs review").trim();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: "disputed",
              disputeReason: reason,
              timeline: [...t.timeline, `Disputed by ${activeUser}: ${reason}`],
            }
          : t
      )
    );
  };

  const resolveDispute = (id, verdict) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: verdict === "approve" ? "confirmed" : "open",
              disputeReason: "",
              timeline: [
                ...t.timeline,
                verdict === "approve"
                  ? "Dispute resolved: points approved"
                  : "Dispute resolved: reopened for rework",
              ],
            }
          : t
      )
    );
  };

  const stats = useMemo(() => {
    const totals = Object.fromEntries(members.map((m) => [m, 0]));
    tasks.forEach((t) => {
      if (t.status === "confirmed" && t.owner && totals[t.owner] !== undefined) {
        totals[t.owner] += t.points;
      }
    });
    const sum = Object.values(totals).reduce((a, b) => a + b, 0);
    const avg = members.length ? sum / members.length : 0;
    const imbalanced = members.filter((m) => sum > 0 && Math.abs(totals[m] - avg) > avg * 0.5);
    return { totals, sum, avg, imbalanced };
  }, [members, tasks]);

  const exportCsv = () => {
    const rows = [
      ["Task", "Owner", "Points", "Status", "Confirmations", "Proof"],
      ...tasks.map((t) => [
        t.title,
        t.owner || "Unassigned",
        t.points,
        t.status,
        t.confirmations.join("|"),
        t.proof,
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectName.toLowerCase().replace(/\s+/g, "-")}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 980, margin: "0 auto", padding: 20 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0 }}>FairShare Board</h1>
          <input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            style={{ marginTop: 6, padding: "4px 8px", fontSize: 14 }}
          />
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label>
            Acting as:{" "}
            <select value={activeUser} onChange={(e) => setActiveUser(e.target.value)}>
              {members.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <button onClick={exportCsv}>Export CSV</button>
          <a href={GITHUB_URL} target="_blank" rel="noreferrer">GitHub</a>
        </div>
      </header>

      {stats.imbalanced.length > 0 && (
        <div style={{ marginTop: 14, padding: 10, background: "#fff4e5", border: "1px solid #f59e0b", borderRadius: 6 }}>
          Workload imbalance alert: {stats.imbalanced.join(", ")} deviate significantly from team average ({stats.avg.toFixed(1)} pts).
        </div>
      )}

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, marginTop: 16 }}>
        {members.map((m) => (
          <div key={m} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
            <strong>{m}</strong>
            <div style={{ fontSize: 22, marginTop: 4 }}>{stats.totals[m] || 0} pts</div>
            <small>Verified credit</small>
          </div>
        ))}
      </section>

      <section style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 18 }}>
        <form onSubmit={addMember} style={{ display: "flex", gap: 6 }}>
          <input placeholder="Add teammate" value={newMember} onChange={(e) => setNewMember(e.target.value)} />
          <button type="submit">Add Member</button>
        </form>
        <form onSubmit={addTask} style={{ display: "flex", gap: 6, flex: 1 }}>
          <input placeholder="New task title" value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: 1 }} />
          <input type="number" min={1} max={100} value={points} onChange={(e) => setPoints(e.target.value)} style={{ width: 70 }} />
          <button type="submit">Create Task</button>
        </form>
      </section>

      <section style={{ marginTop: 20, display: "grid", gap: 12 }}>
        {tasks.map((t) => (
          <div key={t.id} style={{ border: "1px solid #ccc", borderRadius: 8, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <strong>{t.title} ({t.points} pts)</strong>
              <span>Owner: <strong>{t.owner || "Unclaimed"}</strong> | Status: <strong>{t.status}</strong></span>
            </div>

            {t.proof && <div style={{ marginTop: 6, fontSize: 13 }}>Proof: {t.proof}</div>}
            {t.disputeReason && <div style={{ marginTop: 6, color: "#b91c1c", fontSize: 13 }}>Dispute: {t.disputeReason}</div>}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
              {!t.owner && <button onClick={() => claimTask(t.id)}>Claim Task</button>}
              {t.owner === activeUser && t.status !== "confirmed" && (
                <>
                  <input
                    placeholder="PR / doc / proof link"
                    value={proofInputs[t.id] || ""}
                    onChange={(e) => setProofInputs({ ...proofInputs, [t.id]: e.target.value })}
                  />
                  <button onClick={() => submitProof(t.id)}>Submit Proof</button>
                </>
              )}
              {t.owner && t.owner !== activeUser && t.status === "pending_review" && (
                <button onClick={() => confirmTask(t.id)}>Confirm Work</button>
              )}
              {t.status !== "disputed" && t.owner && (
                <>
                  <input
                    placeholder="Dispute reason"
                    value={disputeInputs[t.id] || ""}
                    onChange={(e) => setDisputeInputs({ ...disputeInputs, [t.id]: e.target.value })}
                  />
                  <button onClick={() => raiseDispute(t.id)}>Raise Dispute</button>
                </>
              )}
              {t.status === "disputed" && (
                <>
                  <button onClick={() => resolveDispute(t.id, "approve")}>Resolve: Award Points</button>
                  <button onClick={() => resolveDispute(t.id, "reopen")}>Resolve: Reopen</button>
                </>
              )}
            </div>

            <ul style={{ marginTop: 10, marginBottom: 0, paddingLeft: 18, fontSize: 12, color: "#555" }}>
              {t.timeline.map((entry, idx) => (
                <li key={idx}>{entry}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <footer style={{ marginTop: 28, paddingTop: 12, borderTop: "1px solid #eee", fontSize: 13 }}>
        Built for SHORE 5th Edition · Source:{" "}
        <a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a>
      </footer>
    </div>
  );
}