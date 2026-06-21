/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { ClientOrder, WorkerLogEntry } from "../types";
import { translations, Language } from "../translations";
import { 
  FileDown, 
  Search, 
  Check, 
  Clock, 
  AlertCircle, 
  TrendingUp, 
  DollarSign, 
  Layers, 
  PlusSquare, 
  FileText,
  User,
  PhoneCall,
  Activity,
  Smartphone
} from "lucide-react";

interface WorkerDashboardProps {
  token: string;
  workerName: string;
  onLogout: () => void;
  lang?: Language;
}

export default function WorkerDashboard({ token, workerName, onLogout, lang = "en" }: WorkerDashboardProps) {
  const t = translations[lang];
  const [orders, setOrders] = useState<ClientOrder[]>([]);

  const [logs, setLogs] = useState<WorkerLogEntry[]>([]);
  
  // Active states
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [error, setError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<ClientOrder | null>(null);

  // Filter orders
  const [orderQuery, setOrderQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("All");

  // Daily task log form inputs
  const [logClientName, setLogClientName] = useState("");
  const [logAmount, setLogAmount] = useState("");
  const [logDescription, setLogDescription] = useState("");
  const [logCategory, setLogCategory] = useState("Printing");
  const [logDate, setLogDate] = useState(new Date().toISOString().split("T")[0]);
  const [logError, setLogError] = useState("");
  const [submittingLog, setSubmittingLog] = useState(false);

  // Selected Order edit state
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderStatusEdit, setOrderStatusEdit] = useState<ClientOrder["status"]>("In Progress");
  const [orderNotesEdit, setOrderNotesEdit] = useState("");
  const [orderPriceEdit, setOrderPriceEdit] = useState("");

  const fetchData = async () => {
    setLoadingOrders(true);
    setError("");
    try {
      const ordersRes = await fetch("/api/orders", {
        headers: { "Authorization": token }
      });
      if (!ordersRes.ok) throw new Error("Could not fetch orders. Re-authenticate.");
      const ordersData = await ordersRes.json();
      setOrders(ordersData);

      // Fetch logs
      const logsRes = await fetch("/api/logs", {
        headers: { "Authorization": token }
      });
      if (!logsRes.ok) throw new Error("Could not fetch worker logs.");
      const logsData = await logsRes.json();
      setLogs(logsData);
    } catch (err: any) {
      setError(err.message || "Failed to load database. Try re-logging in.");
    } finally {
      setLoadingOrders(false);
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Handle logging a financial assignment
  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    setLogError("");

    if (!logAmount || Number(logAmount) <= 0) {
      setLogError("Please specify a valid payment amount");
      return;
    }
    if (!logDescription.trim()) {
      setLogError("Please provide a description of the work done");
      return;
    }

    setSubmittingLog(true);

    try {
      const response = await fetch("/api/logs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token
        },
        body: JSON.stringify({
          workerName,
          clientName: logClientName || "General Client",
          amount: Number(logAmount),
          workDescription: logDescription,
          category: logCategory,
          date: logDate,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to save entry");
      }

      // Add to array
      setLogs((prev) => [data.log, ...prev]);

      // Reset form fields
      setLogClientName("");
      setLogAmount("");
      setLogDescription("");
      setLogCategory("Printing");
      
      // Select appropriate order if it corresponds, of course, to prefill
      if (selectedOrder && selectedOrder.clientName.toLowerCase() === logClientName.toLowerCase()) {
        // Also sync order price logged on success
        await updateOrderParams(selectedOrder.id, selectedOrder.status, selectedOrder.notes, Number(logAmount));
      }
    } catch (err: any) {
      setLogError(err.message || "Could not log entry");
    } finally {
      setSubmittingLog(false);
    }
  };

  // Quick select an order to autofill the Worker Sheet log!
  const handleSelectOrderForSheet = (order: ClientOrder) => {
    setLogClientName(order.clientName);
    setLogDescription(`Task completed: ${order.serviceType}`);
    setLogAmount(order.priceLogged > 0 ? order.priceLogged.toString() : "");
    if (order.serviceType.toLowerCase().includes("print")) {
      setLogCategory("Printing");
    } else if (order.serviceType.toLowerCase().includes("design") || order.serviceType.toLowerCase().includes("mod")) {
      setLogCategory("Modification");
    } else {
      setLogCategory("Custom Request");
    }
    
    // Smooth scroll down to log section on mobile
    document.getElementById("log-task-form")?.scrollIntoView({ behavior: "smooth" });
  };

  // Helper function to update orders
  const updateOrderParams = async (id: string, status: ClientOrder["status"], notes: string, price: number) => {
    try {
      const response = await fetch(`/api/orders/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token
        },
        body: JSON.stringify({ status, notes, priceLogged: price }),
      });

      if (!response.ok) {
        throw new Error("Could not update order state");
      }

      const updated = await response.json();
      
      // Update global orders table
      setOrders(prev => prev.map(o => o.id === id ? updated.order : o));
      
      // Reset details pane
      if (selectedOrder?.id === id) {
        setSelectedOrder(updated.order);
      }
    } catch (err: any) {
      alert(err.message || "Failed to edit order parameters");
    }
  };

  // Handle Order parameters submit
  const handleUpdateOrderDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setSavingOrder(true);
    await updateOrderParams(
      selectedOrder.id,
      orderStatusEdit,
      orderNotesEdit,
      Number(orderPriceEdit) || 0
    );
    setSavingOrder(false);
  };

  // Calculate quick metrics for today
  const todayStr = new Date().toISOString().split("T")[0];
  
  const todaySum = logs
    .filter(l => l.date === todayStr)
    .reduce((sum, current) => sum + current.amount, 0);

  const todayCount = logs
    .filter(l => l.date === todayStr).length;

  const totalWorkerReceiptsAllTime = logs
    .filter(l => l.workerName.toLowerCase() === workerName.toLowerCase())
    .reduce((sum, current) => sum + current.amount, 0);

  // Filter conditions
  const filteredOrders = orders.filter((o) => {
    const matchesSearch = 
      o.clientName.toLowerCase().includes(orderQuery.toLowerCase()) ||
      o.serviceType.toLowerCase().includes(orderQuery.toLowerCase()) ||
      o.description.toLowerCase().includes(orderQuery.toLowerCase());
    
    const matchesStatus = orderStatusFilter === "All" || o.status === orderStatusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Top Welcome Title & Logout Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-zinc-900 pb-5 gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-400/10 px-3 py-1 text-xs font-semibold text-yellow-400">
            <Activity className="h-3 w-3 animate-pulse" /> WORKER WORKSPACE ACTIVE
          </span>
          <h1 className="text-2xl font-black text-white uppercase mt-2">
            Worker Sheet <span className="text-yellow-450">& Orders</span>
          </h1>
          <p className="text-zinc-400 text-xs md:text-sm mt-0.5">
            Logged in as employee: <span className="text-yellow-250 font-bold">{workerName}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-xs font-semibold text-zinc-400 hover:bg-zinc-900 hover:text-white transition-colors"
          >
            ↻ Refresh Data
          </button>
          <button
            onClick={onLogout}
            className="rounded-xl border border-red-900/40 bg-red-950/20 px-4 py-2 text-xs font-bold text-red-400 hover:bg-red-950/40 transition-all"
          >
            Logout Workspace
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-red-950/40 border border-red-900/35 p-4 text-xs md:text-sm text-red-400">
          ⚠️ {error} • Refresh the applet or try logging in again.
        </div>
      )}

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 flex items-center gap-4 shadow-md">
          <div className="rounded-xl bg-yellow-400/10 p-3 text-yellow-400 shrink-0">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Today's Earnings</p>
            <h3 className="text-2xl font-black text-white mt-0.5 font-mono">${todaySum.toFixed(2)}</h3>
            <p className="text-zinc-650 text-[10px]">{todayCount} sales recorded today</p>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center gap-4 shadow-md">
          <div className="rounded-xl bg-yellow-400/10 p-3 text-yellow-455 shrink-0">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">My Total Logged</p>
            <h3 className="text-2xl font-black text-white mt-0.5 font-mono">${totalWorkerReceiptsAllTime.toFixed(2)}</h3>
            <p className="text-zinc-650 text-[10px]">Your personal log sum</p>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center gap-4 shadow-md">
          <div className="rounded-xl bg-yellow-400/10 p-3 text-yellow-400 shrink-0">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest">Pending Orders</p>
            <h3 className="text-2xl font-black text-white mt-0.5 font-mono">
              {orders.filter(o => o.status === "Pending").length}
            </h3>
            <p className="text-zinc-650 text-[10px]">Awaiting print & review</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Orders Tracker & Worker Form Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left 2 columns: Active Orders & Status Updates */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card rounded-2xl p-5 shadow-lg">
            
            {/* Table Header Controls */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-base font-bold text-white uppercase tracking-tight">
                  Client <span className="text-yellow-400">Order Inbox</span>
                </h3>
                <p className="text-zinc-500 text-xs">Review client requests and downloaded assets.</p>
              </div>

              {/* Simple Responsive Filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    type="text"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="Search client..."
                    className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 pl-9 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-yellow-450 focus:ring-1 focus:ring-yellow-400"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-xs text-white focus:outline-none focus:border-yellow-400"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            {/* Orders Inbox Table */}
            {loadingOrders ? (
              <div className="py-12 text-center text-zinc-500 text-sm">
                Loading orders database securely...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="py-12 border border-dashed border-zinc-900 rounded-xl text-center text-zinc-500 text-sm">
                No active orders found matching your filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-900 text-zinc-500 uppercase tracking-wider font-semibold">
                      <th className="py-3 px-2">Order Date</th>
                      <th className="py-3 px-2">Client Details</th>
                      <th className="py-3 px-2">Service Requested</th>
                      <th className="py-3 px-2">Status</th>
                      <th className="py-3 px-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900/60">
                    {filteredOrders.map((order) => {
                      const dateObj = new Date(order.createdAt);
                      const formattedDate = dateObj.toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      });

                      const statusColorMap = {
                        Pending: "bg-amber-500/10 text-amber-500 border-amber-500/20",
                        "In Progress": "bg-blue-500/10 text-blue-400 border-blue-500/20",
                        Completed: "bg-emerald-500/10 text-emerald-450 border-emerald-500/20",
                        Cancelled: "bg-zinc-800 text-zinc-400 border-zinc-700",
                      };

                      return (
                        <tr 
                          key={order.id}
                          className={`hover:bg-zinc-900/40 transition-colors ${
                            selectedOrder?.id === order.id ? "bg-yellow-400/[0.02]" : ""
                          }`}
                        >
                          <td className="py-4 px-2 text-zinc-500 font-mono text-[10px]">
                            {formattedDate}
                          </td>
                          <td className="py-4 px-2">
                            <div className="font-bold text-white max-w-[124px] truncate">{order.clientName}</div>
                            {order.clientContact && (
                              <div className="text-[10px] text-zinc-550 flex items-center gap-1 mt-0.5">
                                <PhoneCall className="h-2 w-2" /> {order.clientContact}
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-2">
                            <div className="text-zinc-300 font-medium truncate max-w-[150px]">
                              {order.serviceType}
                            </div>
                            {order.fileName && (
                              <div className="mt-1 flex flex-col gap-1">
                                <span className="text-[10px] text-zinc-400 truncate max-w-[150px]" title={order.originalFileName}>
                                  📎 {order.originalFileName}
                                </span>
                                <a
                                  href={`/api/download/${order.fileName}`}
                                  download={order.originalFileName}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-yellow-400 hover:text-yellow-300 hover:underline"
                                >
                                  <FileText className="h-3 w-3" /> Direct Download ⬇
                                </a>
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-2">
                            <select
                              value={order.status}
                              onChange={async (e) => {
                                const newStatus = e.target.value as ClientOrder["status"];
                                await updateOrderParams(order.id, newStatus, order.notes, order.priceLogged);
                              }}
                              className={`rounded-lg border bg-zinc-950 px-2.5 py-1 text-[11px] font-bold focus:outline-none focus:ring-1 focus:ring-yellow-400 cursor-pointer ${
                                order.status === "Pending" ? "text-amber-500 border-amber-500/30" :
                                order.status === "In Progress" ? "text-blue-400 border-blue-500/30" :
                                order.status === "Completed" ? "text-emerald-400 border-emerald-500/30 font-extrabold" :
                                "text-zinc-400 border-zinc-750"
                              }`}
                            >
                              <option value="Pending" className="bg-zinc-950 text-amber-500 font-bold">Pending ⏳</option>
                              <option value="In Progress" className="bg-zinc-950 text-blue-400 font-bold">In Progress ⚙️</option>
                              <option value="Completed" className="bg-zinc-950 text-emerald-450 font-bold">Completed ✅</option>
                              <option value="Cancelled" className="bg-zinc-950 text-zinc-400 font-semibold">Cancelled ❌</option>
                            </select>
                          </td>
                          <td className="py-4 px-2 text-right">
                            <div className="flex justify-end items-center gap-1.5 flex-wrap">
                              <button
                                onClick={() => {
                                  setSelectedOrder(order);
                                  setOrderStatusEdit(order.status);
                                  setOrderNotesEdit(order.notes);
                                  setOrderPriceEdit(order.priceLogged > 0 ? order.priceLogged.toString() : "");
                                }}
                                className="rounded-lg bg-zinc-900 hover:bg-zinc-805 px-2.5 py-1.5 text-zinc-400 hover:text-white border border-zinc-800 text-[11px] transition"
                                title="Manage Status & Files"
                              >
                                Edit ✍️
                              </button>
                              
                              {order.fileName ? (
                                <>
                                  <a
                                    href={`/api/download/${order.fileName}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-805 px-2.5 py-1.5 text-zinc-400 hover:text-white transition inline-flex items-center gap-1 text-[11px]"
                                    title="Open file in a new tab"
                                  >
                                    Open ↗
                                  </a>
                                  <a
                                    href={`/api/download/${order.fileName}`}
                                    download={order.originalFileName}
                                    className="rounded-lg bg-yellow-400/10 hover:bg-yellow-400 px-2.5 py-1.5 text-yellow-500 hover:text-black font-bold border border-yellow-400/25 transition inline-flex items-center gap-1 text-[11px]"
                                    title="Direct Download File"
                                  >
                                    Download ⬇
                                  </a>
                                </>
                              ) : (
                                <span className="text-zinc-600 text-[10px] italic pr-1 select-none">Walk-in</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick Details Sidebar Overlay/Card */}
          {selectedOrder && (
            <div className="glass-card rounded-2xl p-6 shadow-xl animate-in slide-in-from-bottom duration-200">
              <div className="flex justify-between items-start border-b border-zinc-900 pb-4 mb-4">
                <div>
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">Order Management Block</h4>
                  <h3 className="text-lg font-black text-white mt-1 uppercase">
                    Client: <span className="text-yellow-400">{selectedOrder.clientName}</span>
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="text-zinc-500 hover:text-zinc-200 text-xs"
                >
                  ✕ Close Details
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Details Column */}
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] text-zinc-550 uppercase font-black tracking-widest block">Client Contact details</span>
                    <p className="text-sm text-zinc-200 mt-1 font-semibold flex items-center gap-1.5">
                      <Smartphone className="h-4 w-4 text-zinc-450" /> {selectedOrder.clientContact || "None listed"}
                    </p>
                  </div>

                  <div>
                    <span className="text-[10px] text-zinc-550 uppercase font-black tracking-widest block">Service Type Requested</span>
                    <p className="text-sm text-yellow-400 font-bold mt-1">
                      {selectedOrder.serviceType}
                    </p>
                  </div>

                  {selectedOrder.description && (
                    <div>
                      <span className="text-[10px] text-zinc-550 uppercase font-make tracking-widest block">Client Upload Instructions</span>
                      <p className="text-xs bg-zinc-900/50 rounded-xl p-3 text-zinc-300 mt-1.5 leading-relaxed italic border border-zinc-850">
                        "{selectedOrder.description}"
                      </p>
                    </div>
                  )}

                  {selectedOrder.fileName ? (
                    <div>
                      <span className="text-[10px] text-zinc-550 uppercase font-black tracking-widest block mb-2">Attached File Asset</span>
                      <div className="flex items-center justify-between rounded-xl bg-yellow-400/[0.02] border border-yellow-400/20 p-3.5">
                        <div className="truncate max-w-[180px]">
                          <div className="text-xs font-semibold text-white truncate">{selectedOrder.originalFileName}</div>
                          <div className="text-[10px] text-zinc-500 mt-0.5">{(selectedOrder.fileSize / (1024 * 1024)).toFixed(2)} MB • {selectedOrder.fileType.split("/")[1]?.toUpperCase() || "FILE"}</div>
                        </div>
                        <a
                          href={`/api/download/${selectedOrder.fileName}`}
                          download={selectedOrder.originalFileName}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-bold text-black hover:bg-yellow-350 transition"
                        >
                          <FileDown className="h-3.5 w-3.5" /> Download
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-zinc-500 italic">No files uploaded for this client order. Just physical walk-in request.</div>
                  )}
                </div>

                {/* Status and Notes Update Column */}
                <form onSubmit={handleUpdateOrderDetails} className="space-y-4 bg-zinc-900/40 rounded-2xl p-4 border border-zinc-900">
                  <h4 className="text-xs font-black uppercase text-center text-zinc-400 tracking-wider">Update Status Bar</h4>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Action Status</label>
                    <select
                      value={orderStatusEdit}
                      onChange={(e) => setOrderStatusEdit(e.target.value as ClientOrder["status"])}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-white"
                    >
                      <option value="Pending">Pending (Not actioned)</option>
                      <option value="In Progress">In Progress (Printing/Modifying)</option>
                      <option value="Completed">Completed (Ready for pickup)</option>
                      <option value="Cancelled">Cancelled (No action)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Estimated / Quoted Price ($)</label>
                    <input
                      type="number"
                      placeholder="e.g. 15.00"
                      value={orderPriceEdit}
                      onChange={(e) => setOrderPriceEdit(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Worker Actions Taken Notes</label>
                    <textarea
                      rows={2.5}
                      placeholder="Provide print specs, ink usage comments, status changes..."
                      value={orderNotesEdit}
                      onChange={(e) => setOrderNotesEdit(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-2 text-xs text-white resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingOrder}
                    className="w-full rounded-lg bg-yellow-400 p-2.5 text-xs font-bold text-black hover:bg-yellow-350 active:scale-[0.98]"
                  >
                    {savingOrder ? "Saving..." : "Verify & Save Status Update"}
                  </button>
                </form>

              </div>
            </div>
          )}
        </div>

        {/* Right 1 column: Worker Sheet inputting logs */}
        <div className="space-y-6">
          
          {/* Worker log Form */}
          <div 
            id="log-task-form"
            className="glass-card rounded-2xl p-5 shadow-lg"
          >
            <div className="flex items-center gap-2 mb-4 border-b border-zinc-900 pb-3">
              <PlusSquare className="h-4 w-4 text-yellow-450" />
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-tight">Today's Sales logger</h3>
                <p className="text-[10px] text-zinc-400">Put payments and work done instantly into the daily sheet.</p>
              </div>
            </div>

            <form onSubmit={handleAddLog} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">
                  Client Name or General
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ahmed (or Walk-in)"
                  value={logClientName}
                  onChange={(e) => setLogClientName(e.target.value)}
                  className="w-full rounded-xl border border-zinc-850 bg-zinc-900 p-3 text-xs text-white focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">
                    Receipt Amount ($) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 15.50"
                    required
                    value={logAmount}
                    onChange={(e) => setLogAmount(e.target.value)}
                    className="w-full rounded-xl border border-zinc-850 bg-zinc-900 p-3 text-xs text-white font-semibold text-yellow-400 focus:outline-none focus:border-yellow-400"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">
                    Service Type
                  </label>
                  <select
                    value={logCategory}
                    onChange={(e) => setLogCategory(e.target.value)}
                    className="w-full rounded-xl border border-zinc-850 bg-zinc-900 p-3 text-xs text-white focus:outline-none focus:border-yellow-450"
                  >
                    <option value="Printing">Printing 🖨️</option>
                    <option value="Modification">Design Mod 🎨</option>
                    <option value="Custom Request">Custom Work ⭐</option>
                    <option value="Other">Other Category 💸</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">
                  What you physically printed / made *
                </label>
                <input
                  type="text"
                  placeholder="e.g. 10x glossy brochures color"
                  required
                  value={logDescription}
                  onChange={(e) => setLogDescription(e.target.value)}
                  className="w-full rounded-xl border border-zinc-850 bg-zinc-900 p-3 text-xs text-white focus:outline-none focus:border-yellow-400"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-1">
                  Log Date
                </label>
                <input
                  type="date"
                  required
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full rounded-xl border border-zinc-850 bg-zinc-900 p-3 text-xs text-white focus:outline-none focus:border-yellow-400"
                />
              </div>

              {logError && (
                <div className="rounded-lg bg-red-950/40 border border-red-900/35 p-2.5 text-[11px] text-red-450">
                  ⚠️ {logError}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingLog}
                className="w-full rounded-xl bg-yellow-400 p-3.5 text-xs font-black uppercase text-black hover:bg-yellow-350 active:scale-[0.98] transition disabled:opacity-50"
              >
                {submittingLog ? "Submitting Log..." : "Log Daily payment Entry"}
              </button>
            </form>
          </div>

          {/* Quick logs list for today */}
          <div className="glass-card rounded-2xl p-5 shadow-lg max-h-[460px] overflow-y-auto">
            <h4 className="text-xs font-black uppercase tracking-wider text-zinc-400 mb-3.5 border-b border-zinc-900 pb-2">
              logged activity list ({logs.filter(l => l.workerName.toLowerCase() === workerName.toLowerCase()).length})
            </h4>

            {loadingLogs ? (
              <p className="text-zinc-600 text-xs py-4">Securing records...</p>
            ) : logs.length === 0 ? (
              <p className="text-zinc-500 text-xs py-8 text-center italic">No worker transactions logged yet.</p>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => {
                  const logCategoryIcon = {
                    Printing: "🖨️",
                    Modification: "🎨",
                    "Custom Request": "⭐",
                    Other: "💸",
                  }[log.category] || "💸";

                  return (
                    <div 
                      key={log.id}
                      className="rounded-xl bg-zinc-900/40 border border-zinc-900 p-3 flex justify-between items-start gap-3 hover:bg-zinc-900/70 transition"
                    >
                      <div className="truncate">
                        <div className="flex items-center gap-1">
                          <span className="text-sm">{logCategoryIcon}</span>
                          <span className="text-xs font-bold text-white truncate max-w-[120px]">{log.clientName}</span>
                          <span className="text-[9px] text-zinc-500 bg-zinc-800 rounded px-1">{log.workerName}</span>
                        </div>
                        <p className="text-[10px] text-zinc-400 mt-1 truncate max-w-[160px]">{log.workDescription}</p>
                        <p className="text-[9px] text-zinc-550 font-mono mt-0.5">{log.date}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-mono font-black text-yellow-450">${log.amount.toFixed(2)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
