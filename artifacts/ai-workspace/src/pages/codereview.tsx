import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Code2, Plus, X, Trash2, ChevronDown, ChevronUp, ShieldAlert, Zap, Lightbulb, Bug } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useListCodeReviews, useCreateCodeReview, useDeleteCodeReview } from "@workspace/api-client-react";
import { getListCodeReviewsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const schema = z.object({
  title: z.string().min(1, "Title required"),
  code: z.string().min(1, "Code required"),
  language: z.string().min(1, "Language required"),
  prUrl: z.string().optional(),
  description: z.string().optional(),
});

interface CodeReview {
  id: number;
  title: string;
  language: string;
  prUrl: string | null;
  summary: string;
  overallScore: number | null;
  issues: string[];
  suggestions: string[];
  securityIssues: string[];
  performanceIssues: string[];
  createdAt: string;
}

function scoreColor(s: number) {
  if (s >= 80) return "text-emerald-400";
  if (s >= 60) return "text-amber-400";
  return "text-red-400";
}

export default function CodeReviewPage() {
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: reviews, isLoading } = useListCodeReviews({ query: { queryKey: getListCodeReviewsQueryKey() } });
  const createMutation = useCreateCodeReview();
  const deleteMutation = useDeleteCodeReview();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", code: "", language: "typescript", prUrl: "", description: "" },
  });

  function onSubmit(values: z.infer<typeof schema>) {
    createMutation.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Code review complete" });
        form.reset();
        setShowForm(false);
        qc.invalidateQueries({ queryKey: getListCodeReviewsQueryKey() });
      },
      onError: () => toast({ title: "Review failed", variant: "destructive" }),
    });
  }

  const reviewList = reviews as CodeReview[] | undefined;

  return (
    <Shell>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold">Code Review</h1>
            <p className="text-sm text-muted-foreground mt-0.5">AI-powered code analysis, security, and performance review</p>
          </div>
          <Button data-testid="button-new-review" onClick={() => setShowForm(!showForm)} size="sm">
            {showForm ? <><X className="w-4 h-4 mr-1.5" />Cancel</> : <><Plus className="w-4 h-4 mr-1.5" />Review Code</>}
          </Button>
        </div>

        {showForm && (
          <div className="border border-border rounded-lg p-5 bg-card mb-6">
            <h2 className="text-sm font-medium mb-4">Submit Code for Review</h2>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl><Input data-testid="input-review-title" placeholder="Auth middleware refactor" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="language" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Language</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-language">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {["typescript","javascript","python","java","go","rust","c","cpp","csharp","ruby","php"].map(l => (
                            <SelectItem key={l} value={l}>{l}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="prUrl" render={({ field }) => (
                    <FormItem>
                      <FormLabel>PR URL (optional)</FormLabel>
                      <FormControl><Input data-testid="input-pr-url" placeholder="https://github.com/..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Context (optional)</FormLabel>
                      <FormControl><Input data-testid="input-review-description" placeholder="What does this code do?" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="code" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code</FormLabel>
                    <FormControl><Textarea data-testid="input-code" placeholder="Paste your code here..." rows={10} className="font-mono text-sm" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button data-testid="button-submit-review" type="submit" size="sm" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Reviewing..." : "Review Code"}
                </Button>
              </form>
            </Form>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-16 rounded-lg bg-secondary animate-pulse" />)}</div>
        ) : !reviewList || reviewList.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-lg">
            <Code2 className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No code reviews yet</p>
            <p className="text-xs text-muted-foreground mt-1">Submit code to get an AI review</p>
          </div>
        ) : (
          <div className="space-y-2">
            {reviewList.map(review => (
              <div key={review.id} data-testid={`card-review-${review.id}`} className="border border-border rounded-lg bg-card overflow-hidden">
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-secondary/50 transition-colors"
                  onClick={() => setExpanded(expanded === review.id ? null : review.id)}
                >
                  <div className="w-8 h-8 rounded-md bg-cyan-400/10 flex items-center justify-center flex-shrink-0">
                    <Code2 className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{review.title}</p>
                    <p className="text-xs text-muted-foreground">{review.language} · {new Date(review.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {review.securityIssues.length > 0 && <span className="flex items-center gap-1 text-red-400"><ShieldAlert className="w-3.5 h-3.5" />{review.securityIssues.length}</span>}
                    {review.overallScore !== null && <span className={cn("text-lg font-bold", scoreColor(review.overallScore))}>{Math.round(review.overallScore)}%</span>}
                    {expanded === review.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                  <button
                    data-testid={`button-delete-review-${review.id}`}
                    onClick={e => { e.stopPropagation(); deleteMutation.mutate({ id: review.id }, { onSuccess: () => { toast({ title: "Review deleted" }); qc.invalidateQueries({ queryKey: getListCodeReviewsQueryKey() }); } }); }}
                    className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {expanded === review.id && (
                  <div className="px-4 pb-4 border-t border-border pt-4 space-y-4">
                    <p className="text-sm text-foreground">{review.summary}</p>
                    <div className="grid grid-cols-2 gap-4">
                      {review.issues.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-amber-400 flex items-center gap-1 mb-2"><Bug className="w-3.5 h-3.5" />Issues</p>
                          <ul className="space-y-1">{review.issues.map((i, idx) => <li key={idx} className="text-xs text-foreground">· {i}</li>)}</ul>
                        </div>
                      )}
                      {review.suggestions.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-blue-400 flex items-center gap-1 mb-2"><Lightbulb className="w-3.5 h-3.5" />Suggestions</p>
                          <ul className="space-y-1">{review.suggestions.map((s, idx) => <li key={idx} className="text-xs text-foreground">· {s}</li>)}</ul>
                        </div>
                      )}
                      {review.securityIssues.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-red-400 flex items-center gap-1 mb-2"><ShieldAlert className="w-3.5 h-3.5" />Security</p>
                          <ul className="space-y-1">{review.securityIssues.map((s, idx) => <li key={idx} className="text-xs text-foreground">· {s}</li>)}</ul>
                        </div>
                      )}
                      {review.performanceIssues.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-orange-400 flex items-center gap-1 mb-2"><Zap className="w-3.5 h-3.5" />Performance</p>
                          <ul className="space-y-1">{review.performanceIssues.map((p, idx) => <li key={idx} className="text-xs text-foreground">· {p}</li>)}</ul>
                        </div>
                      )}
                    </div>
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
