import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Video, Plus, X, Trash2, ChevronDown, ChevronUp, CheckSquare, MessageSquare } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useListMeetings, useCreateMeeting, useDeleteMeeting } from "@workspace/api-client-react";
import { getListMeetingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  title: z.string().min(1, "Title required"),
  transcript: z.string().min(10, "Transcript required"),
  participants: z.string().optional(),
});

interface Meeting {
  id: number;
  title: string;
  summary: string;
  actionItems: string[];
  decisions: string[];
  participants: string | null;
  createdAt: string;
}

export default function Meetings() {
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: meetings, isLoading } = useListMeetings({ query: { queryKey: getListMeetingsQueryKey() } });
  const createMutation = useCreateMeeting();
  const deleteMutation = useDeleteMeeting();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", transcript: "", participants: "" },
  });

  function onSubmit(values: z.infer<typeof schema>) {
    createMutation.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Meeting summarized" });
        form.reset();
        setShowForm(false);
        qc.invalidateQueries({ queryKey: getListMeetingsQueryKey() });
      },
      onError: () => toast({ title: "Failed to summarize", variant: "destructive" }),
    });
  }

  const meetingList = meetings as Meeting[] | undefined;

  return (
    <Shell>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold">Meeting Summarizer</h1>
            <p className="text-sm text-muted-foreground mt-0.5">AI-powered meeting summaries, action items, and decisions</p>
          </div>
          <Button data-testid="button-new-meeting" onClick={() => setShowForm(!showForm)} size="sm">
            {showForm ? <><X className="w-4 h-4 mr-1.5" />Cancel</> : <><Plus className="w-4 h-4 mr-1.5" />New Meeting</>}
          </Button>
        </div>

        {showForm && (
          <div className="border border-border rounded-lg p-5 bg-card mb-6">
            <h2 className="text-sm font-medium mb-4">Summarize Meeting</h2>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Meeting title</FormLabel>
                      <FormControl><Input data-testid="input-meeting-title" placeholder="Q4 Planning Session" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="participants" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Participants (optional)</FormLabel>
                      <FormControl><Input data-testid="input-meeting-participants" placeholder="Alice, Bob, Carol" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="transcript" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Transcript</FormLabel>
                    <FormControl><Textarea data-testid="input-meeting-transcript" placeholder="Paste the meeting transcript here..." rows={8} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button data-testid="button-submit-meeting" type="submit" size="sm" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Analyzing..." : "Summarize Meeting"}
                </Button>
              </form>
            </Form>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 rounded-lg bg-secondary animate-pulse" />)}</div>
        ) : !meetingList || meetingList.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-lg">
            <Video className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No meetings yet</p>
            <p className="text-xs text-muted-foreground mt-1">Add a meeting transcript to get started</p>
          </div>
        ) : (
          <div className="space-y-2">
            {meetingList.map(meeting => (
              <div key={meeting.id} data-testid={`card-meeting-${meeting.id}`} className="border border-border rounded-lg bg-card overflow-hidden">
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-secondary/50 transition-colors"
                  onClick={() => setExpanded(expanded === meeting.id ? null : meeting.id)}
                >
                  <div className="w-8 h-8 rounded-md bg-amber-400/10 flex items-center justify-center flex-shrink-0">
                    <Video className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{meeting.title}</p>
                    <p className="text-xs text-muted-foreground">{new Date(meeting.createdAt).toLocaleDateString()}{meeting.participants ? ` · ${meeting.participants}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><CheckSquare className="w-3.5 h-3.5" />{meeting.actionItems.length} actions</span>
                    <span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" />{meeting.decisions.length} decisions</span>
                    {expanded === meeting.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                  <button
                    data-testid={`button-delete-meeting-${meeting.id}`}
                    onClick={e => { e.stopPropagation(); deleteMutation.mutate({ id: meeting.id }, { onSuccess: () => { toast({ title: "Meeting deleted" }); qc.invalidateQueries({ queryKey: getListMeetingsQueryKey() }); } }); }}
                    className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {expanded === meeting.id && (
                  <div className="px-4 pb-4 border-t border-border pt-4 space-y-4">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">Summary</p>
                      <p className="text-sm text-foreground">{meeting.summary}</p>
                    </div>
                    {meeting.actionItems.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1.5">Action Items</p>
                        <ul className="space-y-1">
                          {meeting.actionItems.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <CheckSquare className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {meeting.decisions.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-muted-foreground mb-1.5">Decisions</p>
                        <ul className="space-y-1">
                          {meeting.decisions.map((d, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                              {d}
                            </li>
                          ))}
                        </ul>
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
