import { Link } from "wouter";
import { FileText, MessageSquare, BarChart3, Video, Users, Code2, Search, Workflow, TrendingUp, Activity } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useGetDashboardStats, useGetRecentActivity, useGetUsageMetrics } from "@workspace/api-client-react";
import { getGetDashboardStatsQueryKey, getGetRecentActivityQueryKey, getGetUsageMetricsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";

const modules = [
  { href: "/documents", label: "Documents", icon: FileText, color: "text-blue-400", bg: "bg-blue-400/10", stat: "totalDocuments" },
  { href: "/chat", label: "Doc Q&A", icon: MessageSquare, color: "text-violet-400", bg: "bg-violet-400/10", stat: "totalChatMessages" },
  { href: "/sql", label: "SQL Agent", icon: BarChart3, color: "text-emerald-400", bg: "bg-emerald-400/10", stat: "totalSqlQueries" },
  { href: "/meetings", label: "Meetings", icon: Video, color: "text-amber-400", bg: "bg-amber-400/10", stat: "totalMeetings" },
  { href: "/resumes", label: "Resumes", icon: Users, color: "text-pink-400", bg: "bg-pink-400/10", stat: "totalResumes" },
  { href: "/codereview", label: "Code Review", icon: Code2, color: "text-cyan-400", bg: "bg-cyan-400/10", stat: "totalCodeReviews" },
  { href: "/research", label: "Research", icon: Search, color: "text-orange-400", bg: "bg-orange-400/10", stat: "totalResearchJobs" },
  { href: "/workflows", label: "Workflows", icon: Workflow, color: "text-green-400", bg: "bg-green-400/10", stat: "totalWorkflows" },
];

const activityTypeColors: Record<string, string> = {
  document: "bg-blue-400/20 text-blue-400",
  meeting: "bg-amber-400/20 text-amber-400",
  resume: "bg-pink-400/20 text-pink-400",
  codereview: "bg-cyan-400/20 text-cyan-400",
  research: "bg-orange-400/20 text-orange-400",
  workflow: "bg-green-400/20 text-green-400",
  chat: "bg-violet-400/20 text-violet-400",
  sql: "bg-emerald-400/20 text-emerald-400",
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey() } });
  const { data: activity } = useGetRecentActivity({ query: { queryKey: getGetRecentActivityQueryKey() } });
  const { data: usage } = useGetUsageMetrics({ query: { queryKey: getGetUsageMetricsQueryKey() } });

  const statMap = stats as Record<string, number> | undefined;

  return (
    <Shell>
      <div className="p-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">
            {user ? `Good to see you, ${user.name.split(" ")[0]}` : "Dashboard"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Your AI workspace at a glance</p>
        </div>

        {/* Module grid */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          {modules.map(({ href, label, icon: Icon, color, bg, stat }) => (
            <Link key={href} href={href}>
              <a
                data-testid={`card-module-${label.toLowerCase().replace(/\s+/g, "-")}`}
                className="block p-4 rounded-lg border border-border bg-card hover:border-primary/30 hover:bg-card/80 transition-all group"
              >
                <div className={`w-8 h-8 rounded-md ${bg} flex items-center justify-center mb-3`}>
                  <Icon className={`w-4 h-4 ${color}`} />
                </div>
                <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
                <p className="text-xl font-semibold text-foreground">
                  {statsLoading ? "—" : (statMap?.[stat] ?? 0)}
                </p>
              </a>
            </Link>
          ))}
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-3 gap-4">
          {/* Recent activity */}
          <div className="col-span-2 border border-border rounded-lg p-4 bg-card">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-medium">Recent Activity</h2>
            </div>
            {!activity || activity.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground">No activity yet</p>
                <p className="text-xs text-muted-foreground mt-1">Start using a module to see activity here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {(activity as Array<{ id: number; type: string; title: string; description: string; createdAt: string }>).slice(0, 10).map((item) => (
                  <div key={item.id} data-testid={`activity-item-${item.id}`} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${activityTypeColors[item.type] ?? "bg-muted text-muted-foreground"} flex-shrink-0 mt-0.5`}>
                      {item.type}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">{item.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                    </div>
                    <span className="text-xs text-muted-foreground flex-shrink-0">{timeAgo(item.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Usage metrics */}
          <div className="border border-border rounded-lg p-4 bg-card">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-medium">Usage by Module</h2>
            </div>
            {usage ? (
              <div className="space-y-2">
                {Object.entries((usage as { requestsByModule: Record<string, number> }).requestsByModule ?? {}).map(([mod, count]) => {
                  const total = Object.values((usage as { requestsByModule: Record<string, number> }).requestsByModule ?? {}).reduce((a, b) => a + b, 0) || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={mod}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground capitalize">{mod}</span>
                        <span className="text-foreground">{count}</span>
                      </div>
                      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                <div className="pt-2 border-t border-border mt-2">
                  <p className="text-xs text-muted-foreground">Total requests</p>
                  <p className="text-lg font-semibold text-foreground">{(usage as { totalRequests: number }).totalRequests}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-4">No data yet</p>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
