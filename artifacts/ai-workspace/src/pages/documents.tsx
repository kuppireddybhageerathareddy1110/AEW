import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FileText, Trash2, Plus, X } from "lucide-react";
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

export default function Documents() {
  const [showForm, setShowForm] = useState(false);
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

  return (
    <Shell>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold">Documents</h1>
            <p className="text-sm text-muted-foreground mt-0.5">Upload company documents for AI Q&A</p>
          </div>
          <Button data-testid="button-add-document" onClick={() => setShowForm(!showForm)} size="sm">
            {showForm ? <><X className="w-4 h-4 mr-1.5" />Cancel</> : <><Plus className="w-4 h-4 mr-1.5" />Add Document</>}
          </Button>
        </div>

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

        {isLoading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 rounded-lg bg-secondary animate-pulse" />)}</div>
        ) : !documents || documents.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-lg">
            <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No documents yet</p>
            <p className="text-xs text-muted-foreground mt-1">Upload a document to enable AI Q&A</p>
          </div>
        ) : (
          <div className="space-y-2">
            {(documents as Array<{ id: number; name: string; type: string; size: number; status: string; uploadedAt: string }>).map((doc) => (
              <div key={doc.id} data-testid={`card-document-${doc.id}`} className="flex items-center gap-4 p-4 border border-border rounded-lg bg-card hover:border-border/80 transition-colors">
                <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{doc.name}</p>
                  <p className="text-xs text-muted-foreground">{doc.type} · {(doc.size / 1000).toFixed(1)}kb · {new Date(doc.uploadedAt).toLocaleDateString()}</p>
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
