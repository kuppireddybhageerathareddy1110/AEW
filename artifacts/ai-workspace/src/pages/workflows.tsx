import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Workflow, Plus, X, RefreshCw, CheckCircle, XCircle, Clock } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useListWorkflows, useCreateWorkflow, useGetWorkflow } from "@workspace/api-client-react";
import { getListWorkflowsQueryKey, getGetWorkflowQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const schema = z.object({
  command: z.string().min(5, "Command required"),
});

interface WorkflowItem {
  id: number;
  command: string;
  status: string;
  steps: string[];
  result: string | null;
  logs: string | null;
  createdAt: string;
  completedAt: string | null;
}

function StatusIcon({ status }: { status: string }) {
  if (status === "completed") return <CheckCircle className="w-4 h-4 text-emerald-400" />;
  if (status === "failed") return <XCircle className="w-4 h-4 text-red-400" />;
  if (status === "running") return <RefreshCw className="w-4 h-4 text-primary animate-spin" />;
  return <Clock className="w-4 h-4 text-muted-foreground" />;
}

function WorkflowPoller({ wfId, onUpdate }: { wfId: number; onUpdate: () => void }) {
  const { data: wf } = useGetWorkflow(wfId, {
    query: {
      queryKey: getGetWorkflowQueryKey(wfId),
      refetchInterval: (query) => {
        const data = query.state.data as WorkflowItem | undefined;
        return data && ["completed", "failed"].includes(data.status) ? false : 2000;
      },
    }
  });

  useEffect(() => {
    if (wf) {
      const w = wf as WorkflowItem;
      if (["completed", "failed"].includes(w.status)) onUpdate();
    }
  }, [wf]);

  return null;
}

export default function Workflows() {
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<WorkflowItem | null>(null);
  const [pollingIds, setPollingIds] = useState<number[]>([]);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: workflows, isLoading } = useListWorkflows({ query: { queryKey: getListWorkflowsQueryKey() } });
  const createMutation = useCreateWorkflow();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { command: "" },
  });

  function onSubmit(values: z.infer<typeof schema>) {
    createMutation.mutate({ data: values }, {
      onSuccess: (res) => {
        const wf = res as WorkflowItem;
        toast({ title: "Workflow started" });
        form.reset();
        setShowForm(false);
        setPollingIds(ids => [...ids, wf.id]);
        qc.invalidateQueries({ queryKey: getListWorkflowsQueryKey() });
      },
      onError: () => toast({ title: "Failed to start workflow", variant: "destructive" }),
    });
  }

  const wfList = workflows as WorkflowItem[] | undefined;

  const statusBadge: Record<string, string> = {
    pending: "bg-muted text-muted-foreground",
    running: "bg-primary/15 text-primary",
    completed: "bg-emerald-400/15 text-emerald-400",
    failed: "bg-red-400/15 text-red-400",
  };

  return (
    <Shell>
      {pollingIds.map(id => (
        <WorkflowPoller key={id} wfId={id} onUpdate={() => {
          qc.invalidateQueries({ queryKey: getListWorkflowsQueryKey() });
          setPollingIds(ids => ids.filter(i => i !== id));
        }} />
      ))}

      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold">Workflow Automation</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Run AI-generated multi-step workflows from plain English commands</p>
          </div>
          <Button data-testid="button-new-workflow" onClick={() => setShowForm(!showForm)} size="sm">
            {showForm ? <><X className="w-4 h-4 mr-1.5" />Cancel</> : <><Plus className="w-4 h-4 mr-1.5" />New Workflow</>}
          </Button>
        </div>

        {showForm && (
          <div className="border border-border rounded-lg p-5 bg-card mb-6">
            <h2 className="text-sm font-medium mb-3">Create Workflow</h2>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="command" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Natural language command</FormLabel>
                    <FormControl>
                      <Textarea
                        data-testid="input-workflow-command"
                        placeholder="Send weekly performance report to all team managers, then archive old reports older than 30 days..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button data-testid="button-submit-workflow" type="submit" size="sm" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Starting..." : "Execute Workflow"}
                </Button>
              </form>
            </Form>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 rounded-lg bg-secondary animate-pulse" />)}</div>
        ) : !wfList || wfList.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-lg">
            <Workflow className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No workflows yet</p>
            <p className="text-xs text-muted-foreground mt-1">Create a workflow to automate multi-step tasks</p>
          </div>
        ) : (
          <div className="space-y-2">
            {wfList.map(wf => (
              <div key={wf.id} data-testid={`card-workflow-${wf.id}`} className="border border-border rounded-lg bg-card overflow-hidden">
                <button
                  className="w-full flex items-center gap-3 p-4 hover:bg-secondary/50 transition-colors text-left"
                  onClick={() => setSelected(selected?.id === wf.id ? null : wf)}
                >
                  <StatusIcon status={wf.status} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">{wf.command}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{new Date(wf.createdAt).toLocaleString()}</p>
                  </div>
                  <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", statusBadge[wf.status] ?? "bg-muted text-muted-foreground")}>
                    {wf.status}
                  </span>
                </button>

                {selected?.id === wf.id && (
                  <div className="border-t border-border px-4 pb-4 pt-3 space-y-3">
                    {wf.steps && wf.steps.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-2">Steps</p>
                        <ol className="space-y-1.5">
                          {wf.steps.map((step, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <span className="w-5 h-5 rounded-full bg-primary/15 text-primary text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-medium">{i + 1}</span>
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                    {wf.result && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1.5">Result</p>
                        <p className="text-sm text-foreground bg-secondary rounded p-3">{wf.result}</p>
                      </div>
                    )}
                    {wf.logs && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1.5">Execution Log</p>
                        <pre className="text-xs text-muted-foreground bg-secondary rounded p-3 whitespace-pre-wrap font-mono">{wf.logs}</pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}
