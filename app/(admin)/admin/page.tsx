"use client";

import React, { useState } from "react";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Editor" | "Viewer";
  status: "Active" | "Pending";
}

const INITIAL_USERS: UserRow[] = [
  { id: "USR-01", name: "Aarav Nair", email: "aarav@example.com", role: "Admin", status: "Active" },
  { id: "USR-02", name: "Meera Krishnan", email: "meera@example.com", role: "Editor", status: "Active" },
  { id: "USR-03", name: "Rohan Varma", email: "rohan@example.com", role: "Viewer", status: "Pending" },
  { id: "USR-04", name: "Divya Menon", email: "divya@example.com", role: "Editor", status: "Active" },
];

export default function TempAdminDashboard() {
  const [activeTab, setActiveTab] = useState<"overview" | "users" | "settings">("overview");
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<UserRow[]>(INITIAL_USERS);

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id: string) => {
    setUsers((prev) => prev.filter((u) => u.id !== id));
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <aside className="w-60 bg-slate-900 text-slate-100 flex flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between mb-8">
            <span className="text-lg font-bold tracking-tight">AdminPanel</span>
            <span className="text-[10px] uppercase bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded">
              Temp
            </span>
          </div>

          <nav className="space-y-1.5 text-sm">
            {(["overview", "users", "settings"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`w-full text-left px-3 py-2 rounded-lg capitalize transition ${
                  activeTab === tab
                    ? "bg-indigo-600 text-white font-medium"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        <div className="text-xs text-slate-400 border-t border-slate-800 pt-4">
          Logged in as <span className="text-slate-200 font-medium">admin@local</span>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <h1 className="text-lg font-semibold capitalize">{activeTab}</h1>
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </header>

        {/* Body */}
        <main className="p-6 space-y-6 max-w-6xl w-full mx-auto">
          {/* KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: "Total Users", value: users.length.toString(), delta: "+12%" },
              { label: "Active Sessions", value: "148", delta: "+5%" },
              { label: "Monthly Revenue", value: "$12,480", delta: "+18%" },
              { label: "Pending Tasks", value: "7", delta: "-2" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm"
              >
                <p className="text-xs text-slate-500">{stat.label}</p>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-2xl font-bold">{stat.value}</span>
                  <span className="text-xs font-medium text-emerald-600">{stat.delta}</span>
                </div>
              </div>
            ))}
          </section>

          {/* Users Table */}
          {activeTab !== "settings" ? (
            <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="font-semibold text-sm">Recent Users</h2>
                <span className="text-xs text-slate-500">{filteredUsers.length} records</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                    <tr>
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((user) => (
                      <tr key={user.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3">
                          <div className="font-medium">{user.name}</div>
                          <div className="text-xs text-slate-500">{user.email}</div>
                        </td>
                        <td className="px-5 py-3 text-slate-600">{user.role}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              user.status === "Active"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {user.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={() => handleDelete(user.id)}
                            className="text-xs text-rose-600 hover:underline"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-slate-400">
                          No matching users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            <section className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <h2 className="font-semibold text-base">Temporary Settings Placeholder</h2>
              <p className="text-sm text-slate-600">
                Connect your backend API or authentication provider here when ready.
              </p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
