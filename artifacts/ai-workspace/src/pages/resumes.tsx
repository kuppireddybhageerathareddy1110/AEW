import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Users, Plus, X, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useListResumes, useAnalyzeResume, useDeleteResume } from "@workspace/api-client-react";
import { getListResumesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const schema = z.object({
  candidateName: z.string().min(1, "Name required"),
  jobTitle: z.string().optional(),
  jobDescription: z.string().min(1, "Job description required"),
  resumeContent: z.string().min(1, "Resume content required"),
});

interface Resume {
  id: number;
  candidateName: string;
  jobTitle: string;
  overallScore: number;
  skillsScore: number | null;
  experienceScore: number | null;
  projectsScore: number | null;
  educationScore: number | null;
  strengths: string[];
  weaknesses: string[];
  recommendation: string;
  createdAt: string;
}

function ScoreBar({ label, score, weight }: { label: string; score: number | null; weight: string }) {
  const s = score ?? 0;
  const color = s >= 80 ? "bg-emerald-400" : s >= 60 ? "bg-amber-400" : "bg-red-400";
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-muted-foreground">{label} <span className="text-muted-foreground/50">({weight})</span></span>
        <span className="text-foreground font-medium">{Math.round(s)}%</span>
      </div>
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
        <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${s}%` }} />
      </div>
    </div>
  );
}

function scoreColor(s: number) {
  if (s >= 80) return "text-emerald-400";
  if (s >= 60) return "text-amber-400";
  return "text-red-400";
}

export default function Resumes() {
  const [showForm, setShowForm] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: resumes, isLoading } = useListResumes({ query: { queryKey: getListResumesQueryKey() } });
  const analyzeMutation = useAnalyzeResume();
  const deleteMutation = useDeleteResume();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { candidateName: "", jobTitle: "", jobDescription: "", resumeContent: "" },
  });

  function onSubmit(values: z.infer<typeof schema>) {
    analyzeMutation.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Resume analyzed" });
        form.reset();
        setShowForm(false);
        qc.invalidateQueries({ queryKey: getListResumesQueryKey() });
      },
      onError: () => toast({ title: "Analysis failed", variant: "destructive" }),
    });
  }

  const resumeList = resumes as Resume[] | undefined;

  return (
    <Shell>
      <div className="p-6 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold">Resume Screener</h1>
            <p className="text-sm text-muted-foreground mt-0.5">AI-powered candidate scoring against job requirements</p>
          </div>
          <Button data-testid="button-new-resume" onClick={() => setShowForm(!showForm)} size="sm">
            {showForm ? <><X className="w-4 h-4 mr-1.5" />Cancel</> : <><Plus className="w-4 h-4 mr-1.5" />Screen Resume</>}
          </Button>
        </div>

        {showForm && (
          <div className="border border-border rounded-lg p-5 bg-card mb-6">
            <h2 className="text-sm font-medium mb-4">Analyze Candidate</h2>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="candidateName" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Candidate name</FormLabel>
                      <FormControl><Input data-testid="input-candidate-name" placeholder="Jane Smith" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="jobTitle" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Job title</FormLabel>
                      <FormControl><Input data-testid="input-job-title" placeholder="Senior Engineer" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="jobDescription" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Job description</FormLabel>
                    <FormControl><Textarea data-testid="input-job-description" placeholder="Paste job requirements here..." rows={4} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="resumeContent" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Resume content</FormLabel>
                    <FormControl><Textarea data-testid="input-resume-content" placeholder="Paste resume text here..." rows={6} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button data-testid="button-submit-resume" type="submit" size="sm" disabled={analyzeMutation.isPending}>
                  {analyzeMutation.isPending ? "Analyzing..." : "Analyze Resume"}
                </Button>
              </form>
            </Form>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-16 rounded-lg bg-secondary animate-pulse" />)}</div>
        ) : !resumeList || resumeList.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-lg">
            <Users className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm font-medium">No resumes screened yet</p>
            <p className="text-xs text-muted-foreground mt-1">Submit a resume to get an AI score</p>
          </div>
        ) : (
          <div className="space-y-2">
            {resumeList.sort((a, b) => b.overallScore - a.overallScore).map(resume => (
              <div key={resume.id} data-testid={`card-resume-${resume.id}`} className="border border-border rounded-lg bg-card overflow-hidden">
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-secondary/50 transition-colors"
                  onClick={() => setExpanded(expanded === resume.id ? null : resume.id)}
                >
                  <div className="w-8 h-8 rounded-full bg-pink-400/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-semibold text-pink-400">{resume.candidateName[0]}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{resume.candidateName}</p>
                    <p className="text-xs text-muted-foreground">{resume.jobTitle} · {new Date(resume.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("text-xl font-bold", scoreColor(resume.overallScore))}>{Math.round(resume.overallScore)}%</span>
                    {expanded === resume.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </div>
                  <button
                    data-testid={`button-delete-resume-${resume.id}`}
                    onClick={e => { e.stopPropagation(); deleteMutation.mutate({ id: resume.id }, { onSuccess: () => { toast({ title: "Resume deleted" }); qc.invalidateQueries({ queryKey: getListResumesQueryKey() }); } }); }}
                    className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {expanded === resume.id && (
                  <div className="px-4 pb-4 border-t border-border pt-4 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <ScoreBar label="Skills" score={resume.skillsScore} weight="40%" />
                      <ScoreBar label="Experience" score={resume.experienceScore} weight="30%" />
                      <ScoreBar label="Projects" score={resume.projectsScore} weight="20%" />
                      <ScoreBar label="Education" score={resume.educationScore} weight="10%" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-medium text-emerald-400 mb-1.5">Strengths</p>
                        <ul className="space-y-1">
                          {resume.strengths.map((s, i) => (
                            <li key={i} className="text-xs text-foreground flex gap-1.5"><span className="text-emerald-400">+</span>{s}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-red-400 mb-1.5">Weaknesses</p>
                        <ul className="space-y-1">
                          {resume.weaknesses.map((w, i) => (
                            <li key={i} className="text-xs text-foreground flex gap-1.5"><span className="text-red-400">-</span>{w}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">Recommendation</p>
                      <p className="text-sm text-foreground">{resume.recommendation}</p>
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
