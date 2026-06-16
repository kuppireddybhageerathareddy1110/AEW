import { User, Shield, Mail, Calendar, Building2 } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useAuth } from "@/lib/auth";

const roleDescriptions: Record<string, string> = {
  ADMIN: "Full access to all modules, users, and settings",
  ENGINEER: "Access to Code Review, SQL Agent, Research, and Documents",
  MANAGER: "Access to Meetings, Workflows, Dashboard, and Reports",
  HR: "Access to Resume Screener and People Analytics",
  EMPLOYEE: "Standard access to Documents, Chat, and Meetings",
};

export default function Settings() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <Shell>
      <div className="p-6 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Your account and workspace information</p>
        </div>

        {/* Profile card */}
        <div className="border border-border rounded-lg bg-card p-6 mb-4">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
              <span className="text-xl font-bold text-primary">{user.name?.[0]?.toUpperCase()}</span>
            </div>
            <div>
              <h2 className="text-base font-semibold">{user.name}</h2>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <span className="inline-block mt-1.5 text-xs px-2 py-0.5 rounded-full bg-primary/15 text-primary font-medium">
                {user.role}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Full name</p>
                <p className="text-sm font-medium" data-testid="text-user-name">{user.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center flex-shrink-0">
                <Mail className="w-4 h-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="text-sm font-medium" data-testid="text-user-email">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center flex-shrink-0">
                <Shield className="w-4 h-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Role</p>
                <p className="text-sm font-medium" data-testid="text-user-role">{user.role}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center flex-shrink-0">
                <Calendar className="w-4 h-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Member since</p>
                <p className="text-sm font-medium" data-testid="text-user-joined">
                  {new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Role permissions */}
        <div className="border border-border rounded-lg bg-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-medium">Role Permissions</h2>
          </div>
          <p className="text-sm text-foreground mb-2">{roleDescriptions[user.role] ?? "Standard workspace access"}</p>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {[
              { label: "Dashboard", allowed: true },
              { label: "Documents & Q&A", allowed: true },
              { label: "SQL Analytics", allowed: ["ADMIN", "ENGINEER", "MANAGER"].includes(user.role) },
              { label: "Meeting Summarizer", allowed: true },
              { label: "Resume Screener", allowed: ["ADMIN", "HR"].includes(user.role) },
              { label: "Code Review", allowed: ["ADMIN", "ENGINEER"].includes(user.role) },
              { label: "Research", allowed: ["ADMIN", "ENGINEER", "MANAGER"].includes(user.role) },
              { label: "Workflow Automation", allowed: ["ADMIN", "MANAGER"].includes(user.role) },
            ].map(({ label, allowed }) => (
              <div key={label} className="flex items-center gap-2 py-1">
                <div className={`w-1.5 h-1.5 rounded-full ${allowed ? "bg-emerald-400" : "bg-muted-foreground"}`} />
                <span className={`text-xs ${allowed ? "text-foreground" : "text-muted-foreground"}`}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Shell>
  );
}
