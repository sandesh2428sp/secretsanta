"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  CheckCircle2,
  Sparkles,
  Eye,
  Clock,
  Search,
  Trash2,
  Lock,
  Unlock,
  Wand2,
  Download,
  RotateCcw,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import DashboardStats from "@/components/DashboardStats";

export default function AdminDashboardClient({ initialData }) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [searchQuery, setSearchQuery] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [notice, setNotice] = useState({ type: "", text: "" });
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmInput, setResetConfirmInput] = useState("");
  const [pinnedPairs, setPinnedPairs] = useState([]);
  const [selectedGiver, setSelectedGiver] = useState("");
  const [selectedReceiver, setSelectedReceiver] = useState("");

  const refreshOverview = async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    const json = await res.json();
    if (res.ok) {
      setData(json);
    }
    router.refresh();
  };

  const handleToggleRegistration = async () => {
    const nextOpen = !data.settings?.registration_open;
    setBusyAction("toggle-reg");
    setNotice({ type: "", text: "" });
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registration_open: nextOpen }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: json.error || "Failed to update registration status." });
        return;
      }
      setNotice({ type: "success", text: json.message });
      await refreshOverview();
    } finally {
      setBusyAction("");
    }
  };

  const handleAddPinnedPair = () => {
    if (!selectedGiver || !selectedReceiver || selectedGiver === selectedReceiver) return;
    setPinnedPairs((prev) => [
      ...prev,
      { giver_id: selectedGiver, receiver_id: selectedReceiver },
    ]);
    setSelectedGiver("");
    setSelectedReceiver("");
  };

  const handleRemovePinnedPair = (giverId) => {
    setPinnedPairs((prev) => prev.filter((p) => p.giver_id !== giverId));
  };

  const handleGenerateAssignments = async () => {
    setBusyAction("generate");
    setNotice({ type: "", text: "" });
    try {
      const res = await fetch("/api/admin/assignments/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinnedPairs }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: json.error || "Could not generate assignments." });
        return;
      }
      setPinnedPairs([]);
      setNotice({ type: "success", text: json.message });
      await refreshOverview();
    } finally {
      setBusyAction("");
    }
  };

  const handleResetAssignments = async (e) => {
    e.preventDefault();
    if (resetConfirmInput !== "RESET ASSIGNMENTS") return;
    setBusyAction("reset");
    setNotice({ type: "", text: "" });
    try {
      const res = await fetch("/api/admin/assignments/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmText: resetConfirmInput }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: json.error || "Failed to reset assignments." });
        return;
      }
      setResetModalOpen(false);
      setResetConfirmInput("");
      setNotice({ type: "success", text: json.message });
      await refreshOverview();
    } finally {
      setBusyAction("");
    }
  };

  const handleDeleteParticipant = async (participant) => {
    if (!window.confirm(`Remove ${participant.name} (${participant.email}) from Secret Santa 2026?`)) {
      return;
    }
    setBusyAction(`delete-${participant.id}`);
    setNotice({ type: "", text: "" });
    try {
      const res = await fetch(`/api/admin/participants/${participant.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice({ type: "error", text: json.error || "Failed to delete participant." });
        return;
      }
      setNotice({ type: "success", text: json.message });
      await refreshOverview();
    } finally {
      setBusyAction("");
    }
  };

  const filteredParticipants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return data.participants || [];
    return (data.participants || []).filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        (p.wishlist || "").toLowerCase().includes(q)
    );
  }, [data.participants, searchQuery]);

  const statCards = [
    {
      label: "Total Participants",
      value: data.stats?.totalParticipants ?? 0,
      sublabel: `${data.stats?.registrationsCompleted ?? 0} registrations completed`,
      icon: Users,
      accent: "pine",
    },
    {
      label: "Assignments Generated",
      value: data.stats?.assignmentsGenerated ? data.stats?.assignmentsCount ?? 0 : "0",
      sublabel: data.stats?.assignmentsGenerated ? "Active & locked" : "Pending generation",
      icon: Sparkles,
      accent: "gold",
    },
    {
      label: "Revealed Recipients",
      value: data.stats?.revealedCount ?? 0,
      sublabel: "Spun the Santa wheel",
      icon: Eye,
      accent: "crimson",
    },
    {
      label: "Pending Participants",
      value: data.stats?.pendingCount ?? 0,
      sublabel: "Yet to spin wheel",
      icon: Clock,
      accent: "pine",
    },
  ];

  const regOpen = Boolean(data.settings?.registration_open);
  const assignmentsGenerated = Boolean(data.settings?.assignments_generated);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="glass-festive rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-400/20 border border-gold-400/35 text-gold-300 text-xs font-bold uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Protected Admin Command Center</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold text-snow">
            Secret Santa 2026 Organizer Console
          </h1>
          <p className="text-sm text-pine-200">
            Manage registrations, run the atomic derangement matcher, and monitor gift reveals.
          </p>
        </div>

        {/* Control Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleToggleRegistration}
            disabled={Boolean(busyAction) || (assignmentsGenerated && !regOpen)}
            title={
              assignmentsGenerated && !regOpen
                ? "Reset assignments before reopening registration"
                : ""
            }
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all disabled:opacity-50 ${
              regOpen
                ? "bg-crimson-700/80 hover:bg-crimson-600 border-crimson-400/40 text-white"
                : "bg-pine-600/80 hover:bg-pine-500 border-pine-300/40 text-white"
            }`}
          >
            {busyAction === "toggle-reg" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : regOpen ? (
              <Lock className="w-4 h-4 text-gold-300" />
            ) : (
              <Unlock className="w-4 h-4 text-gold-300" />
            )}
            <span>{regOpen ? "Close Registrations" : "Reopen Registrations"}</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateAssignments}
            disabled={Boolean(busyAction) || regOpen || assignmentsGenerated}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gold-400 hover:bg-gold-300 text-pine-950 font-bold text-sm shadow-gold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {busyAction === "generate" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4 text-crimson-700" />
            )}
            <span>Generate Assignments</span>
          </button>

          <a
            href="/api/admin/export"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-snow text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4 text-gold-300" />
            <span>Export CSV</span>
          </a>

          {assignmentsGenerated && (
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-crimson-900/70 hover:bg-crimson-800 border border-crimson-400/40 text-crimson-100 text-sm font-semibold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Assignments</span>
            </button>
          )}
        </div>
      </div>

      {/* Guidance Banner */}
      {regOpen && !assignmentsGenerated && (
        <div className="rounded-2xl bg-pine-800/60 border border-gold-400/25 px-5 py-3.5 text-sm text-pine-100 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-gold-300 shrink-0" />
          <span>
            Registrations are <strong>OPEN</strong>. Close registrations first when everyone has signed up to enable the Secret Santa assignment generator.
          </span>
        </div>
      )}

      {notice.text && (
        <div
          className={`flex items-center gap-2.5 p-4 rounded-2xl border text-sm ${
            notice.type === "error"
              ? "bg-crimson-900/65 border-crimson-400/40 text-crimson-100"
              : "bg-pine-700/65 border-pine-300/40 text-snow"
          }`}
        >
          {notice.type === "error" ? (
            <AlertCircle className="w-5 h-5 shrink-0 text-crimson-300" />
          ) : (
            <CheckCircle2 className="w-5 h-5 shrink-0 text-gold-300" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* 5 Statistics */}
      <DashboardStats stats={statCards} />

      {/* Optional Pre-assign / Pin Pairs */}
      {!assignmentsGenerated && (data.participants?.length || 0) >= 2 && (
        <div className="glass-festive rounded-3xl p-6 space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-snow">
              Pre-assign Secret Santa Pairs (Optional)
            </h2>
            <p className="text-xs text-pine-200 mt-0.5">
              Pin specific Santa → Receiver pairs before generating. Everyone else will be paired randomly.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={selectedGiver}
              onChange={(e) => setSelectedGiver(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-white/15 text-sm text-snow focus:outline-none focus:border-gold-400"
            >
              <option value="">Select Santa (Giver)...</option>
              {(data.participants || [])
                .filter((p) => !pinnedPairs.some((pair) => pair.giver_id === p.id))
                .map((p) => (
                  <option key={p.id} value={p.id} className="bg-pine-950 text-snow">
                    {p.name} ({p.email})
                  </option>
                ))}
            </select>

            <select
              value={selectedReceiver}
              onChange={(e) => setSelectedReceiver(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/30 border border-white/15 text-sm text-snow focus:outline-none focus:border-gold-400"
            >
              <option value="">Select Receiver...</option>
              {(data.participants || [])
                .filter(
                  (p) =>
                    p.id !== selectedGiver &&
                    !pinnedPairs.some((pair) => pair.receiver_id === p.id)
                )
                .map((p) => (
                  <option key={p.id} value={p.id} className="bg-pine-950 text-snow">
                    {p.name} ({p.email})
                  </option>
                ))}
            </select>

            <button
              type="button"
              onClick={handleAddPinnedPair}
              disabled={!selectedGiver || !selectedReceiver || selectedGiver === selectedReceiver}
              className="w-full px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-pine-950 text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              + Pin Pair
            </button>
          </div>

          {pinnedPairs.length > 0 && (
            <div className="space-y-2 pt-1">
              {pinnedPairs.map((pair) => {
                const giver = (data.participants || []).find((p) => p.id === pair.giver_id);
                const receiver = (data.participants || []).find((p) => p.id === pair.receiver_id);
                return (
                  <div
                    key={pair.giver_id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-black/25 border border-gold-400/25 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-snow">
                      <span className="font-semibold text-gold-300">{giver?.name || "Unknown"}</span>
                      <ArrowRight className="w-4 h-4 text-pine-300" />
                      <span className="font-semibold text-snow">{receiver?.name || "Unknown"}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePinnedPair(pair.giver_id)}
                      className="text-xs text-crimson-200 hover:text-crimson-100 font-semibold px-2 py-1 rounded-lg bg-crimson-900/50"
                    >
                      Remove
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Participants Table */}
      <div className="glass-festive rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-display font-bold text-snow">
              Registered Participants ({data.participants?.length || 0})
            </h2>
            <p className="text-xs text-pine-200 mt-0.5">
              Search by name, email, or wishlist item.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-pine-300 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search participants..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-pine-950/75 border border-white/15 focus:border-gold-400 focus:outline-none text-sm text-snow placeholder:text-pine-400"
            />
          </div>
        </div>

        {filteredParticipants.length === 0 ? (
          <div className="text-center py-10 text-pine-200 text-sm">
            {data.participants?.length === 0
              ? "No participants have registered yet."
              : "No participants match your search."}
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {filteredParticipants.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-black/25 border border-white/10 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-snow truncate">{p.name}</p>
                      <p className="text-xs text-pine-200 break-all">{p.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteParticipant(p)}
                      disabled={Boolean(busyAction) || assignmentsGenerated}
                      title={
                        assignmentsGenerated
                          ? "Reset assignments before removing participants"
                          : "Delete registration"
                      }
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-crimson-800/70 hover:bg-crimson-700 text-crimson-100 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {busyAction === `delete-${p.id}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>Delete</span>
                    </button>
                  </div>
                  <div className="text-xs space-y-1 text-pine-100">
                    <p>
                      <span className="text-gold-300 font-semibold">Wishlist: </span>
                      {p.wishlist || <span className="italic text-pine-400">None</span>}
                    </p>
                    {p.gift_preferences && (
                      <p className="text-pine-200">
                        <span className="text-gold-300 font-semibold">Preferences: </span>
                        {p.gift_preferences}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-gold-300">
                  <th className="py-3 px-3">Name</th>
                  <th className="py-3 px-3">Email</th>
                  <th className="py-3 px-3">Wishlist</th>
                  <th className="py-3 px-3">Preferences</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredParticipants.map((p) => (
                  <tr key={p.id} className="hover:bg-white/5 transition-colors align-top">
                    <td className="py-3.5 px-3 font-semibold text-snow whitespace-nowrap">
                      {p.name}
                    </td>
                    <td className="py-3.5 px-3 text-pine-200 whitespace-nowrap">{p.email}</td>
                    <td className="py-3.5 px-3 text-pine-100 max-w-xs whitespace-pre-line">
                      {p.wishlist || <span className="italic text-pine-400">None</span>}
                    </td>
                    <td className="py-3.5 px-3 text-pine-200 max-w-xs">
                      {p.gift_preferences || <span className="italic text-pine-400">—</span>}
                    </td>
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleDeleteParticipant(p)}
                        disabled={Boolean(busyAction) || assignmentsGenerated}
                        title={
                          assignmentsGenerated
                            ? "Reset assignments before removing participants"
                            : "Delete registration"
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-crimson-800/60 hover:bg-crimson-700 text-crimson-100 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {busyAction === `delete-${p.id}` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* All Assignments Table */}
      <div className="glass-festive rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-display font-bold text-snow">
              Secret Santa Assignments ({data.assignments?.length || 0})
            </h2>
            <p className="text-xs text-pine-200 mt-0.5">
              Only authorized admins can view the full matching table.
            </p>
          </div>
        </div>

        {(data.assignments || []).length === 0 ? (
          <div className="text-center py-10 text-pine-200 text-sm">
            No assignments generated yet. Close registrations and click{" "}
            <strong className="text-gold-300">Generate Assignments</strong> above.
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="md:hidden space-y-3">
              {filteredParticipants.map((p) => (
                <div
                  key={p.id}
                  className="rounded-2xl bg-black/25 border border-white/10 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-snow truncate">{p.name}</p>
                      <p className="text-xs text-pine-200 break-all">{p.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteParticipant(p)}
                      disabled={Boolean(busyAction) || assignmentsGenerated}
                      title={
                        assignmentsGenerated
                          ? "Reset assignments before removing participants"
                          : "Delete registration"
                      }
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-crimson-800/70 hover:bg-crimson-700 text-crimson-100 text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {busyAction === `delete-${p.id}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>Delete</span>
                    </button>
                  </div>
                  <div className="text-xs space-y-1 text-pine-100">
                    <p>
                      <span className="text-gold-300 font-semibold">Wishlist: </span>
                      {p.wishlist || <span className="italic text-pine-400">None</span>}
                    </p>
                    {p.gift_preferences && (
                      <p className="text-pine-200">
                        <span className="text-gold-300 font-semibold">Preferences: </span>
                        {p.gift_preferences}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-gold-300">
                  <th className="py-3 px-3">Giver (Secret Santa)</th>
                  <th className="py-3 px-3"></th>
                  <th className="py-3 px-3">Recipient</th>
                  <th className="py-3 px-3">Assigned At</th>
                  <th className="py-3 px-3">Reveal Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {data.assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-white/5 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-snow">{a.giver?.name || a.giver_id}</div>
                      <div className="text-xs text-pine-300">{a.giver?.email}</div>
                    </td>
                    <td className="py-3 px-3 text-gold-300">
                      <ArrowRight className="w-4 h-4" />
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-gold-200">
                        {a.receiver?.name || a.receiver_id}
                      </div>
                      <div className="text-xs text-pine-300">{a.receiver?.email}</div>
                    </td>
                    <td className="py-3 px-3 text-pine-200 whitespace-nowrap">
                      {new Date(a.assigned_at).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {a.revealed_at ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-pine-600/55 border border-pine-300/35 text-xs font-semibold text-pine-100">
                          <CheckCircle2 className="w-3.5 h-3.5 text-gold-300" />
                          Revealed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-pine-200">
                          <Clock className="w-3.5 h-3.5 text-gold-300" />
                          Pending
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Strong Confirmation Modal for Resetting Assignments */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleResetAssignments}
            className="glass-festive rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-5 border-crimson-400/50"
          >
            <div className="flex items-center gap-3 text-crimson-300">
              <AlertTriangle className="w-7 h-7 shrink-0" />
              <h3 className="text-xl font-display font-bold text-snow">
                Reset All Assignments?
              </h3>
            </div>
            <p className="text-sm text-pine-100 leading-relaxed">
              This will permanently erase all current Secret Santa matches and reveal timestamps. Participants who already spun the wheel will receive new matches when you regenerate.
            </p>
            <div className="space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-gold-300">
                Type <code className="px-1.5 py-0.5 rounded bg-black/40">RESET ASSIGNMENTS</code> to confirm
              </label>
              <input
                type="text"
                value={resetConfirmInput}
                onChange={(e) => setResetConfirmInput(e.target.value)}
                placeholder="RESET ASSIGNMENTS"
                className="w-full px-4 py-2.5 rounded-xl bg-pine-950/80 border border-crimson-400/40 focus:border-crimson-400 focus:outline-none text-snow text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setResetModalOpen(false);
                  setResetConfirmInput("");
                }}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-sm text-snow"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetConfirmInput !== "RESET ASSIGNMENTS" || busyAction === "reset"}
                className="px-5 py-2 rounded-xl bg-crimson-600 hover:bg-crimson-500 text-white font-bold text-sm disabled:opacity-45"
              >
                {busyAction === "reset" ? "Resetting..." : "Confirm Reset"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
