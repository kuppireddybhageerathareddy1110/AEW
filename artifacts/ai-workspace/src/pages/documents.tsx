import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FileText, Trash2, Plus, X, Search, Filter, ArrowUpDown } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useListDocuments, useDeleteDocument } from "@workspace/api-client-react";
import { getListDocumentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { customFetch } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

const schema = z.object({
  name: z.string().min(1, "Name required"),
  type: z.string().min(1, "Type required"),
  content: z.string().min(1, "Content required"),
});

const statusColors: Record<string, string> = {
  ready: "bg-emerald-400/15 text-emerald-400",
  processing: "bg-amber-400/15 text-amber-400",
  failed: "bg-red-400/15 text-red-400",
};

const DOC_TYPES = ["text", "policy", "report", "manual", "faq"];
const DOC_STATUSES = ["ready", "processing", "failed"];

interface Doc {
  id: number;
  name: string;
  type: string;
  size: number;
  status: string;
  uploadedAt: string;
}

export default function Documents() {
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: documents, isLoading } = useListDocuments({ query: { queryKey: getListDocumentsQueryKey() } });
  const deleteMutation = useDeleteDocument();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", type: "text", content: "" },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      await customFetch("/api/documents", {
        method: "POST",
        body: JSON.stringify({ ...values, size: values.content.length }),
        headers: { "content-type": "application/json" },
      });
      toast({ title: "Document uploaded" });
      form.reset();
      setShowForm(false);
      qc.invalidateQueries({ queryKey: getListDocumentsQueryKey() });
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    }
  }

  function handleDelete(id: number, name: string) {
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: `Deleted "${name}"` });
        qc.invalidateQueries({ queryKey: getListDocumentsQueryKey() });
      },
      onError: () => toast({ title: "Delete failed", variant: "destructive" }),
    });
  }

  const allDocs = (documents as Doc[] | undefined) ?? [];

  const filtered = useMemo(() => {
    const matches = allDocs.filter(doc => {
      const matchesSearch = search.trim() === "" ||
        doc.name.toLowerCase().includes(search.toLowerCase());
      const matchesType = filterType === "all" || doc.type === filterType;
      const matchesStatus = filterStatus === "all" || doc.status === filterStatus;
      return matchesSearch && matchesType && matchesStatus;
    });

    return [...matches].sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
        case "oldest":
          return new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
        case "az":
          return a.name.localeCompare(b.name);
        case "za":
          return b.name.localeCompare(a.name);
        case "largest":
          return b.size - a.size;
        case "smallest":
          return a.size - b.size;
        default:
          return 0;
      }
    });
  }, [allDocs, search, filterType, filterStatus, sortBy]);

  const hasFilters = search !== "" || filterType !== "all" || filterStatus !== "all";

  function clearFilters() {
    setSearch("");
    setFilterType("all");
    setFilterStatus("all");
  }

  return (
    <Shell>
      <div className="p-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold">Documents</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Upload company documents for AI Q&A</p>
          </div>
          <Button data-testid="button-add-document" onClick={() => setShowForm(!showForm)} size="sm">
            {showForm ? <><X className="w-4 h-4 mr-1.5" />Cancel</> : <><Plus className="w-4 h-4 mr-1.5" />Add Document</>}
          </Button>
        </div>

        {/* Upload form */}
        {showForm && (
          <div className="border border-border rounded-lg p-5 bg-card mb-6">
            <h2 className="text-sm font-medium mb-4">New Document</h2>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Document name</FormLabel>
                      <FormControl><Input data-testid="input-doc-name" placeholder="Q3 Sales Report" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="type" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-doc-type">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="text">Text</SelectItem>
                          <SelectItem value="policy">Policy</SelectItem>
                          <SelectItem value="report">Report</SelectItem>
                          <SelectItem value="manual">Manual</SelectItem>
                          <SelectItem value="faq">FAQ</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="content" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content</FormLabel>
                    <FormControl><Textarea data-testid="input-doc-content" placeholder="Paste document text here..." rows={6} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button data-testid="button-submit-doc" type="submit" size="sm">Upload Document</Button>
              </form>
            </Form>
          </div>
        )}

        {/* Search + filters + sort */}
        {!isLoading && allDocs.length > 0 && (
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {/* Search input */}
            <div className="relative flex-1 min-w-40">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
              <Input
                data-testid="input-search-documents"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search documents..."
                className="pl-8 h-8 text-sm"
              />
              {search && (
                <button
                  data-testid="button-clear-search"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Type filter */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger data-testid="select-filter-type" className="h-8 text-xs w-28">
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  {DOC_TYPES.map(t => (
                    <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status filter */}
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger data-testid="select-filter-status" className="h-8 text-xs w-28">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                {DOC_STATUSES.map(s => (
                  <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Sort */}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger data-testid="select-sort-documents" className="h-8 text-xs w-32">
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="az">Name A → Z</SelectItem>
                  <SelectItem value="za">Name Z → A</SelectItem>
                  <SelectItem value="largest">Largest file</SelectItem>
                  <SelectItem value="smallest">Smallest file</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Clear filters */}
            {hasFilters && (
              <button
                data-testid="button-clear-filters"
                onClick={clearFilters}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap flex items-center gap-1"
              >
                <X className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>
        )}

        {/* Result count when filtering */}
        {!isLoading && hasFilters && allDocs.length > 0 && (
          <p className="text-xs text-muted-foreground mb-3" data-testid="text-filter-count">
            {filtered.length === 0
              ? "No documents match your filters"
              : `${filtered.length} of ${allDocs.length} document${allDocs.length !== 1 ? "s" : ""}`}
          </p>
        )}

        {/* Document list */}
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <div key={i} className="h-14 rounded-lg bg-secondary animate-pulse" />)}
          </div>
        ) : allDocs.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-lg">
            <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No documents yet</p>
            <p className="text-xs text-muted-foreground mt-1">Upload a document to enable AI Q&A</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-lg">
            <Search className="w-7 h-7 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No matches</p>
            <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or filters</p>
            <button
              onClick={clearFilters}
              className="mt-3 text-xs text-primary hover:underline"
              data-testid="button-clear-filters-empty"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((doc) => (
              <div
                key={doc.id}
                data-testid={`card-document-${doc.id}`}
                className="flex items-center gap-4 p-4 border border-border rounded-lg bg-card hover:border-border/80 transition-colors"
              >
                <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {search.trim() ? (
                      <HighlightedText text={doc.name} highlight={search} />
                    ) : doc.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {doc.type} · {(doc.size / 1000).toFixed(1)}kb · {new Date(doc.uploadedAt).toLocaleDateString()}
                  </p>
                </div>
                <span className={cn("text-xs px-2 py-0.5 rounded-full font-medium", statusColors[doc.status] ?? "bg-muted text-muted-foreground")}>
                  {doc.status}
                </span>
                <button
                  data-testid={`button-delete-document-${doc.id}`}
                  onClick={() => handleDelete(doc.id, doc.name)}
                  className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Shell>
  );
}

function HighlightedText({ text, highlight }: { text: string; highlight: string }) {
  if (!highlight.trim()) return <>{text}</>;
  const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  const parts = text.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="bg-primary/25 text-foreground rounded-sm px-0.5">{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}
