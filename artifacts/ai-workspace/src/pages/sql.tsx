import { useState } from "react";
import { BarChart3, Play, Clock } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useRunSqlQuery, useGetSqlHistory } from "@workspace/api-client-react";
import { getGetSqlHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface SqlResult {
  id: number;
  question: string;
  sql: string;
  summary: string;
  results: string | null;
  createdAt: string;
}

export default function SqlPage() {
  const [question, setQuestion] = useState("");
  const [currentResult, setCurrentResult] = useState<SqlResult | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();
  const runMutation = useRunSqlQuery();
  const { data: history } = useGetSqlHistory({ query: { queryKey: getGetSqlHistoryQueryKey() } });

  function handleRun() {
    const q = question.trim();
    if (!q) return;
    runMutation.mutate({ data: { question: q } }, {
      onSuccess: (res) => {
        setCurrentResult(res as SqlResult);
        qc.invalidateQueries({ queryKey: getGetSqlHistoryQueryKey() });
      },
      onError: () => toast({ title: "Query failed", variant: "destructive" }),
    });
  }

  const historyItems = history as SqlResult[] | undefined;

  return (
    <Shell>
      <div className="p-6 max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-xl font-semibold">SQL Analytics Agent</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Ask questions in plain English, get SQL queries and insights</p>
        </div>

        {/* Query input */}
        <div className="border border-border rounded-lg p-5 bg-card mb-6">
          <label className="text-xs font-medium text-muted-foreground mb-2 block">Natural language question</label>
          <Textarea
            data-testid="input-sql-question"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            placeholder="Show me total sales by region for last quarter..."
            rows={3}
            className="mb-3 resize-none"
          />
          <div className="flex items-center gap-3">
            <Button data-testid="button-run-sql" onClick={handleRun} disabled={!question.trim() || runMutation.isPending} size="sm">
              <Play className="w-3.5 h-3.5 mr-1.5" />
              {runMutation.isPending ? "Generating..." : "Run Query"}
            </Button>
            <p className="text-xs text-muted-foreground">Demo schema: sales, employees, products, orders, customers</p>
          </div>
        </div>

        {/* Result */}
        {currentResult && (
          <div data-testid="sql-result" className="border border-border rounded-lg p-5 bg-card mb-6 space-y-4">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1.5">Generated SQL</p>
              <pre className="text-xs bg-secondary rounded p-3 overflow-x-auto font-mono text-foreground whitespace-pre-wrap">{currentResult.sql}</pre>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1.5">Summary</p>
              <p className="text-sm text-foreground">{currentResult.summary}</p>
            </div>
            {currentResult.results && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1.5">Results</p>
                <div className="bg-secondary rounded p-3 overflow-x-auto">
                  {(() => {
                    try {
                      const rows = JSON.parse(currentResult.results) as Record<string, unknown>[];
                      if (rows.length === 0) return <p className="text-xs text-muted-foreground">No rows</p>;
                      return (
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-muted-foreground">
                              {Object.keys(rows[0]).map(k => <th key={k} className="text-left pr-4 pb-1">{k}</th>)}
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((row, i) => (
                              <tr key={i} className="border-t border-border/50">
                                {Object.values(row).map((v, j) => <td key={j} className="pr-4 py-1 text-foreground">{String(v)}</td>)}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      );
                    } catch {
                      return <p className="text-xs text-muted-foreground">{currentResult.results}</p>;
                    }
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* History */}
        {historyItems && historyItems.length > 0 && (
          <div className="border border-border rounded-lg bg-card">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <h2 className="text-sm font-medium">Query History</h2>
            </div>
            <div className="divide-y divide-border">
              {historyItems.map((q) => (
                <button
                  key={q.id}
                  data-testid={`history-sql-${q.id}`}
                  onClick={() => { setCurrentResult(q); setQuestion(q.question); }}
                  className="w-full text-left px-4 py-3 hover:bg-secondary transition-colors"
                >
                  <p className="text-sm text-foreground truncate">{q.question}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{new Date(q.createdAt).toLocaleString()}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
