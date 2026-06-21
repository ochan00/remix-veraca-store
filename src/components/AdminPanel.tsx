/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ClientOrder, WorkerLogEntry } from "../types";
import { translations, Language } from "../translations";
import { 
  Users, 
  DollarSign, 
  Trash2, 
  AlertCircle, 
  CheckCircle, 
  FileSpreadsheet, 
  Grid, 
  ChevronRight, 
  TrendingUp,
  PieChart, 
  FileText,
  Download
} from "lucide-react";

interface AdminPanelProps {
  token: string;
  onLogout: () => void;
  lang?: Language;
}

export default function AdminPanel({ token, onLogout, lang = "en" }: AdminPanelProps) {
  const t = translations[lang];
  const [orders, setOrders] = useState<ClientOrder[]>([]);

  const [logs, setLogs] = useState<WorkerLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"logs" | "orders" | "analytics">("logs");

  // Analytics states
  const [stats, setStats] = useState<any>(null);
  
  const fetchAdminData = async () => {
    setLoading(true);
    setError("");
    try {
      // Load orders
      const ordersRes = await fetch("/api/orders", {
        headers: { "Authorization": token }
      });
      if (!ordersRes.ok) throw new Error("Credentials expired. Please re-login.");
      const ordersData = await ordersRes.json();
      setOrders(ordersData);

      // Load worker logs
      const logsRes = await fetch("/api/logs", {
        headers: { "Authorization": token }
      });
      if (!logsRes.ok) throw new Error("Could not load worker daily logs.");
      const logsData = await logsRes.json();
      setLogs(logsData);

      // Load calculated server stats
      const statsRes = await fetch("/api/admin/stats", {
        headers: { "Authorization": token }
      });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load administration dataset.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [token]);

  // Handle deleting an order (purge)
  const handleDeleteOrder = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this order and its uploaded file from server disk?")) {
      return;
    }

    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "DELETE",
        headers: { "Authorization": token }
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete order");
      }

      setOrders(prev => prev.filter(o => o.id !== id));
      // Refresh statistics
      fetchAdminData();
    } catch (err: any) {
      alert(err.message || "Could not execute task");
    }
  };

  // Handle deleting a logged payment sheet row
  const handleDeleteLog = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this payment log from the worker sheet?")) {
      return;
    }

    try {
      const res = await fetch(`/api/logs/${id}`, {
        method: "DELETE",
        headers: { "Authorization": token }
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete log");
      }

      setLogs(prev => prev.filter(l => l.id !== id));
      // Refresh statistics
      fetchAdminData();
    } catch (err: any) {
      alert(err.message || "Could not delete log row");
    }
  };

  // Computed visual values
  const totalInflow = logs.reduce((sum, curr) => sum + curr.amount, 0);
  const pendingCount = orders.filter(o => o.status === "Pending").length;
  const inProgressCount = orders.filter(o => o.status === "In Progress").length;
  const completedCount = orders.filter(o => o.status === "Completed").length;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Top Welcome Title & Logout Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-zinc-900 pb-5 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-400/10 px-3 py-1 text-xs font-semibold text-red-400 border border-red-900/10">
            👑 STRICT ADMIN ACCESS SECURED
          </span>
          <h1 className="text-2xl font-black text-white uppercase mt-2">
            Veraca Shop <span className="text-yellow-450">Admin Panel</span>
          </h1>
          <p className="text-zinc-400 text-xs md:text-sm mt-0.5">
            Overviewing all activities, file uploads, and employee sheets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchAdminData}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-semibold text-zinc-400 hover:bg-zinc-900 hover:text-white transition-colors"
          >
            ↻ Reload Registry
          </button>
          <button
            onClick={onLogout}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-bold text-red-400 hover:bg-red-950/20 transition-all"
          >
            Exit Admin Area
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-950/40 border border-red-900/35 p-4 text-xs md:text-sm text-red-400">
          ⚠️ {error} • Reset credentials and authenticate again.
        </div>
      )}

      {/* Admin Performance Counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-zinc-550 mb-3 text-xs font-black uppercase tracking-widest">
            <span>Overall Revenue</span>
            <DollarSign className="h-4 w-4 text-yellow-400" />
          </div>
          <h3 className="text-xl md:text-2xl font-black text-white font-mono">${totalInflow.toFixed(2)}</h3>
          <p className="text-[10px] text-zinc-500 mt-1">Total combined earnings</p>
        </div>

        <div className="glass-card rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-zinc-550 mb-3 text-xs font-black uppercase tracking-widest">
            <span>Logs Count</span>
            <FileSpreadsheet className="h-4 w-4 text-yellow-455" />
          </div>
          <h3 className="text-xl md:text-2xl font-black text-white font-mono">{logs.length}</h3>
          <p className="text-[10px] text-zinc-500 mt-1">Worker entries in system</p>
        </div>

        <div className="glass-card rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-zinc-550 mb-3 text-xs font-black uppercase tracking-widest">
            <span>Customer uploads</span>
            <FileText className="h-4 w-4 text-yellow-400" />
          </div>
          <h3 className="text-xl md:text-2xl font-black text-white font-mono">{orders.length}</h3>
          <p className="text-[10px] text-zinc-500 mt-1">Pending action files: {pendingCount}</p>
        </div>

        <div className="glass-card rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-zinc-550 mb-3 text-xs font-black uppercase tracking-widest">
            <span>Completed Jobs</span>
            <CheckCircle className="h-4 w-4 text-emerald-400" />
          </div>
          <h3 className="text-xl md:text-2xl font-black text-emerald-400 font-mono">{completedCount}</h3>
          <p className="text-[10px] text-zinc-500 mt-1">Ready/dispatched: {completedCount}/{orders.length}</p>
        </div>
      </div>

      {loading ? (
        <div className="glass-card rounded-2xl p-12 text-center text-zinc-550 text-sm">
          Securing and indexing administrative transactions database...
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* Tabs header */}
          <div className="flex border-b border-zinc-900">
            <button
              onClick={() => setActiveTab("logs")}
              className={`pb-3.5 px-6 text-sm font-black uppercase tracking-wider border-b-2 transition-all ${
                activeTab === "logs" 
                  ? "border-yellow-400 text-yellow-400" 
                  : "border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              📊 Workers Payment Sheet
            </button>
            <button
              onClick={() => setActiveTab("orders")}
              className={`pb-3.5 px-6 text-sm font-black uppercase tracking-wider border-b-2 transition-all ${
                activeTab === "orders" 
                  ? "border-yellow-400 text-yellow-400" 
                  : "border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              📥 Client Orders & Files
            </button>
            <button
              onClick={() => setActiveTab("analytics")}
              className={`pb-3.5 px-6 text-sm font-black uppercase tracking-wider border-b-2 transition-all ${
                activeTab === "analytics" 
                  ? "border-yellow-400 text-yellow-400" 
                  : "border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              📈 Business Analytics
            </button>
          </div>

          {/* TAB 1: WORKERS SHEET (ALL TRANSACTIONS REGISTERED) */}
          {activeTab === "logs" && (
            <div className="glass-card rounded-2xl p-6 shadow-md space-y-4 font-sans">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-900 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white uppercase">Daily Sheets Master Database</h3>
                  <p className="text-zinc-550 text-xs">Full transactional log submitted by all staff members.</p>
                </div>
                <div className="text-xs font-mono font-black text-yellow-400 bg-yellow-400/5 px-3 py-1.5 rounded-xl border border-yellow-400/10">
                  Calculated Net Receipts: ${totalInflow.toFixed(2)}
                </div>
              </div>

              {logs.length === 0 ? (
                <div className="py-12 text-center text-zinc-500 italic text-sm">
                  The Daily sheet register is currently empty.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-900 text-zinc-550 uppercase font-black tracking-wider pb-3">
                        <th className="py-3 px-2">Log Date</th>
                        <th className="py-3 px-2">Worker Staff</th>
                        <th className="py-3 px-2">Client name</th>
                        <th className="py-3 px-2">Work details</th>
                        <th className="py-3 px-2">Category</th>
                        <th className="py-3 px-2 text-right">Amount</th>
                        <th className="py-3 px-2 text-right">Security</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900/60 font-medium">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-zinc-900/40 text-zinc-300 transition-colors">
                          <td className="py-3.5 px-2 text-zinc-500 font-mono text-[10px]">
                            {log.date}
                          </td>
                          <td className="py-3.5 px-2">
                            <span className="inline-flex items-center gap-1 rounded bg-yellow-405 text-zinc-950 px-1.5 py-0.5 text-[10px] font-black uppercase">
                              {log.workerName}
                            </span>
                          </td>
                          <td className="py-3.5 px-2 font-bold text-white max-w-[120px] truncate">
                            {log.clientName}
                          </td>
                          <td className="py-3.5 px-2 truncate max-w-[200px]" title={log.workDescription}>
                            {log.workDescription}
                          </td>
                          <td className="py-3.5 px-2">
                            <span className="text-[10px] text-zinc-500 bg-zinc-900/60 border border-zinc-850 py-0.5 px-2 rounded-full">
                              {log.category}
                            </span>
                          </td>
                          <td className="py-3.5 px-2 text-right text-yellow-400 font-mono font-bold">
                            ${log.amount.toFixed(2)}
                          </td>
                          <td className="py-3.5 px-2 text-right">
                            <button
                              onClick={() => handleDeleteLog(log.id)}
                              className="rounded-lg p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-950/20 shadow-sm border border-transparent hover:border-red-900/30 transition-all"
                              title="Delete sheet log entry"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CLIENT ORDERS (Asset download & Action removal) */}
          {activeTab === "orders" && (
            <div className="glass-card rounded-2xl p-6 shadow-md space-y-4 font-sans">
              <div className="border-b border-zinc-900 pb-4">
                <h3 className="text-base font-bold text-white uppercase">Client Asset Storage Management</h3>
                <p className="text-zinc-550 text-xs">Overview assets saved to server and delete/purge entries.</p>
              </div>

              {orders.length === 0 ? (
                <div className="py-12 text-center text-zinc-500 italic text-sm">
                  No customer orders uploaded yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-900 text-zinc-550 uppercase font-black tracking-wider pb-3">
                        <th className="py-3 px-2">Client Details</th>
                        <th className="py-3 px-2">Service Type</th>
                        <th className="py-3 px-2">File Uploaded</th>
                        <th className="py-3 px-2">Charged Info</th>
                        <th className="py-3 px-2">Status</th>
                        <th className="py-3 px-2 text-right">Delete</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900/60 font-medium">
                      {orders.map((order) => {
                        const statusColors = {
                          Pending: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
                          "In Progress": "bg-blue-500/10 text-blue-400 border border-blue-500/20",
                          Completed: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
                          Cancelled: "bg-zinc-800 text-zinc-400 border border-zinc-700",
                        };

                        return (
                          <tr key={order.id} className="hover:bg-zinc-900/40 text-zinc-300 transition-colors">
                            <td className="py-3.5 px-2">
                              <div className="font-bold text-white">{order.clientName}</div>
                              {order.clientContact && <div className="text-[10px] text-zinc-500 mt-0.5">{order.clientContact}</div>}
                            </td>
                            <td className="py-3.5 px-2 font-semibold">
                              {order.serviceType}
                            </td>
                            <td className="py-3.5 px-2">
                              {order.fileName ? (
                                <div className="flex flex-col gap-1.5">
                                  <div className="flex items-center gap-1.5 font-bold text-white max-w-[150px] truncate" title={order.originalFileName}>
                                    📎 {order.originalFileName}
                                  </div>
                                  <span className="text-[9px] text-zinc-500">{(order.fileSize / (1024 * 1024)).toFixed(2)} MB • {order.fileType.split("/")[1]?.toUpperCase() || "FILE"}</span>
                                  <a 
                                    href={`/api/download/${order.fileName}`} 
                                    download={order.originalFileName}
                                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-yellow-400 text-black hover:bg-yellow-300 rounded-lg transition-colors w-fit shadow-md font-sans"
                                  >
                                    <Download className="h-3 w-3 stroke-[3px]" />
                                    Download
                                  </a>
                                </div>
                              ) : (
                                <span className="text-zinc-650 italic text-[10px]">No attachment</span>
                              )}
                            </td>
                            <td className="py-3.5 px-2 font-mono text-yellow-400 font-bold">
                              {order.priceLogged > 0 ? `$${order.priceLogged.toFixed(2)}` : <span className="text-zinc-650 font-normal">Unspecified</span>}
                            </td>
                            <td className="py-3.5 px-2">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold ${statusColors[order.status]}`}>
                                {order.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-2 text-right">
                              <button
                                onClick={() => handleDeleteOrder(order.id)}
                                className="rounded-lg p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-950/20 shadow-sm border border-transparent hover:border-red-900/30 transition-all"
                                title="Purge order upload completely"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ANALYTICS (Worker Leaderboards & Categories ratios) */}
          {activeTab === "analytics" && stats && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Workers Leaderboard */}
              <div className="glass-card rounded-2xl p-6 shadow-md space-y-4 font-sans">
                <div className="border-b border-zinc-900 pb-3">
                  <h3 className="text-sm font-bold uppercase text-white">Employee performance Sales</h3>
                  <p className="text-xs text-zinc-500">How much daily payments each logged in worker entered.</p>
                </div>

                <div className="space-y-4 pt-2">
                  {Object.entries(stats.workerBreakdown).length === 0 ? (
                    <p className="text-zinc-650 text-xs italic">No performance logs database found yet.</p>
                  ) : (
                    Object.entries(stats.workerBreakdown)
                      .sort((a: any, b: any) => b[1] - a[1])
                      .map(([name, sum]: any) => {
                        const percent = totalInflow > 0 ? (sum / totalInflow) * 100 : 0;
                        return (
                          <div key={name} className="space-y-1.5ClassName">
                            <div className="flex justify-between text-xs font-semibold">
                              <span className="text-white uppercase font-bold">{name}</span>
                              <span className="text-yellow-405 font-mono">${sum.toFixed(2)} ({percent.toFixed(0)}%)</span>
                            </div>
                            <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
                              <div className="bg-yellow-400 h-2 rounded-full" style={{ width: `${percent}%` }}></div>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>

              {/* Category Breakdown */}
              <div className="glass-card rounded-2xl p-6 shadow-md space-y-4 font-sans">
                <div className="border-b border-zinc-900 pb-3">
                  <h3 className="text-sm font-bold uppercase text-white">Earnings Category Distribution</h3>
                  <p className="text-xs text-zinc-500">Business income generated by services distribution ratio.</p>
                </div>

                <div className="space-y-4 pt-2">
                  {Object.entries(stats.categoryBreakdown).length === 0 ? (
                    <p className="text-zinc-650 text-xs italic">No categorised registers found yet.</p>
                  ) : (
                    Object.entries(stats.categoryBreakdown)
                      .sort((a: any, b: any) => b[1] - a[1])
                      .map(([category, sum]: any) => {
                        const percent = totalInflow > 0 ? (sum / totalInflow) * 100 : 0;
                        return (
                          <div key={category} className="space-y-1.5">
                            <div className="flex justify-between text-xs font-semibold">
                              <span className="text-white font-bold">{category}</span>
                              <span className="text-yellow-405 font-mono">${sum.toFixed(2)} ({percent.toFixed(0)}%)</span>
                            </div>
                            <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
                              <div className="bg-yellow-450 h-2 rounded-full" style={{ width: `${percent}%` }}></div>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              </div>

            </div>
          )}

        </div>
      )}

    </div>
  );
}
