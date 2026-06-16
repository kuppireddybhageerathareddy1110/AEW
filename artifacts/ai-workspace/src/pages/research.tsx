import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Search, Plus, X, Trash2, RefreshCw, FileText } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useListResearchJobs, useCreateResearchJob, useDeleteResearchJob, useGetResearchJob } from "@workspace/api-client-react";
import { getListResearchJobsQueryKey, getGetResearchJobQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const schema = z.object({
  topic: z.string().min(3, "Topic required"),
  depth: z.string().min(1),
});

interface ResearchJob {
  id: number;
  topic: string;
  depth: string;
  status: string;
  findings: string | null;
  factChecked: string | null;
  summary: string | null;
  finalReport: string | null;
  createdAt: string;
  completedAt: string | null;
}

const statusSteps = ["pending", "researching", "fact_checking", "summarizing", "completed"];
const statusColors: Record<string, string> = {
  pending: "text-muted-foreground",
  researching: "text-blue-400",
  fact_checking: "text-amber-400",
  summarizing: "text-violet-400",
  completed: "text-emerald-400",
  failed: "text-red-400",
};

function StatusPipeline({ status }: { status: string }) {
  const activeIdx = statusSteps.indexOf(status);
  return (
    <div className="flex items-center gap-1">
      {statusSteps.map((step, i) => (
        <div key={step} className="flex items-center gap-1">
          <div className={cn(
            "text-xs px-1.5 py-0.5 rounded font-medium",
            i < activeIdx ? "bg-emerald-400/15 text-emerald-400" :
            i === activeIdx ? "bg-primary/15 text-primary" :
            "bg-secondary text-muted-foreground"
          )}>
            {step.replace("_", " ")}
          </div>
          {i < statusSteps.length - 1 && <span className="text-muted-foreground">›</span>}
        </div>
      ))}
    </div>
  );
}

function JobPoller({ jobId, onUpdate }: { jobId: number; onUpdate: () => void }) {
  const { data: job } = useGetResearchJob(jobId, {
    query: {
      queryKey: getGetResearchJobQueryKey(jobId),
      refetchInterval: (query) => {
        const data = query.state.data as ResearchJob | undefined;
        return data && ["completed", "failed"].includes(data.status) ? false : 3000;
      },
    }
  });

  useEffect(() => {
    if (job) {
      const j = job as ResearchJob;
      if (["completed", "failed"].includes(j.status)) onUpdate();
    }
  }, [job]);

  return null;
}

export default function Research() {
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<ResearchJob | null>(null);
  const [pollingIds, setPollingIds] = useState<number[]>([]);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: jobs, isLoading } = useListResearchJobs({ query: { queryKey: getListResearchJobsQueryKey() } });
  const createMutation = useCreateResearchJob();
  const deleteMutation = useDeleteResearchJob();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { topic: "", depth: "standard" },
  });

  function onSubmit(values: z.infer<typeof schema>) {
    createMutation.mutate({ data: values }, {
      onSuccess: (res) => {
        const job = res as ResearchJob;
        toast({ title: "Research started", description: `Researching: ${values.topic}` });
        form.reset();
        setShowForm(false);
        setPollingIds(ids => [...ids, job.id]);
        qc.invalidateQueries({ queryKey: getListResearchJobsQueryKey() });
      },
      onError: () => toast({ title: "Failed to start research", variant: "destructive" }),
    });
  }

  const jobList = jobs as ResearchJob[] | undefined;

  return (
    <Shell>
      {pollingIds.map(id => (
        <JobPoller key={id} jobId={id} onUpdate={() => {
          qc.invalidateQueries({ queryKey: getListResearchJobsQueryKey() });
          setPollingIds(ids => ids.filter(i => i !== id));
        }} />
      ))}

      <div className="flex h-screen overflow-hidden">
        {/* Left: job list */}
        <div className="w-72 flex-shrink-0 border-r border-border flex flex-col">
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div>
              <h1 className="text-sm font-semibold">Research Assistant</h1>
              <p className="text-xs text-muted-foreground">Multi-agent deep research</p>
            </div>
            <Button data-testid="button-new-research" onClick={() => setShowForm(!showForm)} size="sm" variant="outline" className="h-7 px-2">
              {showForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            </Button>
          </div>

          {showForm && (
            <div className="p-4 border-b border-border">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                  <FormField control={form.control} name="topic" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Research topic</FormLabel>
                      <FormControl><Input data-testid="input-research-topic" placeholder="AI trends 2025" className="h-8 text-xs" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="depth" render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Depth</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-depth" className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="quick">Quick</SelectItem>
                          <SelectItem value="standard">Standard</SelectItem>
                          <SelectItem value="deep">Deep</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormItem>
                  )} />
                  <Button data-testid="button-submit-research" type="submit" size="sm" className="w-full h-7 text-xs" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Starting..." : "Start Research"}
                  </Button>
                </form>
              </Form>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 space-y-2">{[1,2].map(i => <div key={i} className="h-12 rounded bg-secondary animate-pulse" />)}</div>
            ) : !jobList || jobList.length === 0 ? (
              <div className="p-6 text-center">
                <Search className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No research jobs yet</p>
              </div>
            ) : (
              jobList.map(job => (
                <button
                  key={job.id}
                  data-testid={`card-research-${job.id}`}
                  onClick={() => setSelected(job)}
                  className={cn("w-full text-left px-4 py-3 border-b border-border hover:bg-secondary/50 transition-colors", selected?.id === job.id && "bg-secondary")}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-medium truncate">{job.topic}</p>
                    {!["completed", "failed"].includes(job.status) && (
                      <RefreshCw className="w-3 h-3 text-primary animate-spin flex-shrink-0 mt-0.5" />
                    )}
                  </div>
                  <p className={cn("text-xs mt-0.5", statusColors[job.status])}>{job.status.replace("_", " ")} · {job.depth}</p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right: report view */}
        <div className="flex-1 overflow-y-auto p-6">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Search className="w-10 h-10 text-muted-foreground mb-3" />
              <p className="text-sm font-medium">Select a research job</p>
              <p className="text-xs text-muted-foreground mt-1">Or start a new one to begin</p>
            </div>
          ) : (
            <div>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold">{selected.topic}</h2>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(selected.createdAt).toLocaleString()} · {selected.depth} depth</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPipeline status={selected.status} />
                  <button
                    data-testid={`button-delete-research-${selected.id}`}
                    onClick={() => deleteMutation.mutate({ id: selected.id }, { onSuccess: () => { toast({ title: "Deleted" }); setSelected(null); qc.invalidateQueries({ queryKey: getListResearchJobsQueryKey() }); } })}
                    className="text-muted-foreground hover:text-destructive transition-colors p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {selected.status === "failed" && (
                <div className="bg-red-400/10 border border-red-400/20 rounded-lg p-4 text-sm text-red-400">
                  Research job failed. Please try again.
                </div>
              )}

              {!["completed", "failed"].includes(selected.status) && (
                <div className="flex items-center gap-2 p-4 bg-primary/5 border border-primary/15 rounded-lg">
                  <RefreshCw className="w-4 h-4 text-primary animate-spin" />
                  <p className="text-sm text-foreground">Research in progress: <span className="text-primary">{selected.status.replace("_", " ")}</span></p>
                </div>
              )}

              {selected.finalReport && (
                <div className="border border-border rounded-lg p-5 bg-card">
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-4 h-4 text-primary" />
                    <p className="text-sm font-medium">Final Report</p>
                  </div>
                  <div className="prose prose-sm prose-invert max-w-none text-sm text-foreground whitespace-pre-wrap">
                    {selected.finalReport}
                  </div>
                </div>
              )}

              {selected.summary && !selected.finalReport && (
                <div className="border border-border rounded-lg p-5 bg-card">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Summary</p>
                  <p className="text-sm text-foreground">{selected.summary}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
