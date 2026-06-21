/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ClientOrder {
  id: string;
  clientName: string;
  clientContact: string;
  serviceType: string;
  description: string;
  fileName: string;
  originalFileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
  notes: string;
  priceLogged: number;
  createdAt: string;
}

export interface WorkerLogEntry {
  id: string;
  workerName: string;
  clientName: string;
  amount: number;
  workDescription: string;
  category: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
}

export interface AdminStats {
  totalRevenue: number;
  ordersCount: number;
  pendingOrders: number;
  logsCount: number;
}
