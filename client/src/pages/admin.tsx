import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend 
} from "recharts";
import { Users, Globe, Clock, TrendingUp, Lock, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ADMIN_PASSWORD = "1234";
const STORAGE_KEY = "admin_auth_ok";

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6"];

interface AnalyticsData {
  totalVisits: number;
  uniqueVisitors: number;
  last24h: number;
  last7d: number;
  last30d: number;
  allTime: number;
  visitsByDay: { date: string; visits: number }[];
  visitsByHour: { hour: string; visits: number }[];
  byCountry: { country: string; visits: number; code: string }[];
  byPath: { path: string; visits: number }[];
  recentVisits: { ip: string; country: string; city: string; userAgent: string; visitedAt: string; path: string }[];
}

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number | string; color: string }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`text-3xl font-bold mt-1 ${color}`}>{typeof value === "number" ? value.toLocaleString() : value}</p>
          </div>
          <div className={`p-3 rounded-full bg-opacity-10 ${color.replace("text-", "bg-")}`}>
            <Icon className={`w-6 h-6 ${color}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY) === "1") setAuthed(true);
  }, []);

  const handleLogin = () => {
    if (password === ADMIN_PASSWORD) {
      sessionStorage.setItem(STORAGE_KEY, "1");
      setAuthed(true);
      setError("");
    } else {
      setError("Incorrect password.");
    }
  };

  if (!authed) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-sm shadow-lg">
          <CardHeader className="text-center">
            <div className="mx-auto bg-indigo-100 rounded-full p-3 w-14 h-14 flex items-center justify-center mb-2">
              <Lock className="w-7 h-7 text-indigo-600" />
            </div>
            <CardTitle className="text-xl">Administrative</CardTitle>
            <p className="text-sm text-muted-foreground">Enter password to continue</p>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleLogin()}
              autoFocus
            />
            {error && <p className="text-sm text-red-500">{error}</p>}
            <Button className="w-full" onClick={handleLogin}>Enter</Button>
            <div className="text-center">
              <Link href="/" className="text-xs text-muted-foreground hover:underline">← Back to book</Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <Dashboard />;
}

function Dashboard() {
  const { data, isLoading, error } = useQuery<AnalyticsData>({
    queryKey: ["/api/admin/analytics"],
    queryFn: async () => {
      const r = await apiRequest("/api/admin/analytics");
      return r.json();
    },
    refetchInterval: 60000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading analytics…</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-red-500">Failed to load analytics data.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <TrendingUp className="w-6 h-6 text-indigo-600" />
            <h1 className="text-xl font-bold">Administrative</h1>
          </div>
          <Link href="/">
            <Button variant="ghost" size="sm" className="flex items-center space-x-1">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Book</span>
            </Button>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={TrendingUp} label="Last 24 Hours" value={data.last24h} color="text-indigo-600" />
          <StatCard icon={Clock} label="Last 7 Days" value={data.last7d} color="text-blue-600" />
          <StatCard icon={Clock} label="Last 30 Days" value={data.last30d} color="text-emerald-600" />
          <StatCard icon={TrendingUp} label="All Time Visits" value={data.allTime} color="text-amber-600" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <StatCard icon={Users} label="Total Unique Visitors (by IP)" value={data.uniqueVisitors} color="text-purple-600" />
          <StatCard icon={Globe} label="Total Visits" value={data.totalVisits} color="text-rose-600" />
        </div>

        {/* Visits Over Time */}
        <Card>
          <CardHeader>
            <CardTitle>Visits Over Time (Last 30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data.visitsByDay} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="visits" stroke="#6366f1" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Visits By Hour */}
        <Card>
          <CardHeader>
            <CardTitle>Visits by Hour of Day (All Time)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.visitsByHour} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="visits" fill="#6366f1" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Geography */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Globe className="w-5 h-5" />
                <span>Visits by Country</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.byCountry.length === 0 ? (
                <p className="text-muted-foreground text-sm">No geographic data yet.</p>
              ) : (
                <div className="space-y-3">
                  {data.byCountry.slice(0, 10).map((c, i) => (
                    <div key={c.country} className="flex items-center space-x-3">
                      <span className="text-lg">{getFlagEmoji(c.code)}</span>
                      <div className="flex-1">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium">{c.country || "Unknown"}</span>
                          <span className="text-muted-foreground">{c.visits.toLocaleString()}</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.round((c.visits / data.byCountry[0].visits) * 100)}%`,
                              backgroundColor: COLORS[i % COLORS.length]
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Country Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              {data.byCountry.length === 0 ? (
                <p className="text-muted-foreground text-sm">No geographic data yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={data.byCountry.slice(0, 8)}
                      dataKey="visits"
                      nameKey="country"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label={({ country, percent }) => percent > 0.05 ? `${country} ${(percent * 100).toFixed(0)}%` : ""}
                      labelLine={false}
                    >
                      {data.byCountry.slice(0, 8).map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any) => [v.toLocaleString(), "Visits"]} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Visits */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Visits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Time</th>
                    <th className="text-left py-2 pr-4 font-medium text-muted-foreground">IP</th>
                    <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Location</th>
                    <th className="text-left py-2 font-medium text-muted-foreground">Browser</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentVisits.map((v, i) => (
                    <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-2 pr-4 text-muted-foreground whitespace-nowrap">
                        {new Date(v.visitedAt).toLocaleString()}
                      </td>
                      <td className="py-2 pr-4 font-mono text-xs">{v.ip || "—"}</td>
                      <td className="py-2 pr-4">
                        {[v.city, v.country].filter(Boolean).join(", ") || "Unknown"}
                      </td>
                      <td className="py-2 text-xs text-muted-foreground max-w-xs truncate">
                        {parseUA(v.userAgent)}
                      </td>
                    </tr>
                  ))}
                  {data.recentVisits.length === 0 && (
                    <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">No visits yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

      </main>
    </div>
  );
}

function getFlagEmoji(code: string) {
  if (!code || code.length !== 2) return "🌐";
  return code.toUpperCase().replace(/./g, c => String.fromCodePoint(127397 + c.charCodeAt(0)));
}

function parseUA(ua: string) {
  if (!ua) return "Unknown";
  if (/OPR|Opera/.test(ua)) return "Opera";
  if (/Edg\//.test(ua)) return "Edge";
  if (/Chrome\//.test(ua)) return "Chrome";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Safari\//.test(ua) && !/Chrome/.test(ua)) return "Safari";
  return ua.substring(0, 60);
}
