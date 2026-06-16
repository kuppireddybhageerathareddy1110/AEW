import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, BookOpen } from "lucide-react";
import Shell from "@/components/layout/shell";
import { useAskDocument, useGetChatHistory } from "@workspace/api-client-react";
import { getGetChatHistoryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: string[];
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  const askMutation = useAskDocument();
  const { data: history } = useGetChatHistory({ query: { queryKey: getGetChatHistoryQueryKey() } });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend() {
    const q = input.trim();
    if (!q || askMutation.isPending) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: q }]);
    askMutation.mutate({ data: { question: q } }, {
      onSuccess: (res) => {
        const answer = res as { answer: string; sources: string[] };
        setMessages(prev => [...prev, { role: "assistant", content: answer.answer, sources: answer.sources }]);
        qc.invalidateQueries({ queryKey: getGetChatHistoryQueryKey() });
      },
      onError: () => {
        setMessages(prev => [...prev, { role: "assistant", content: "An error occurred. Please try again." }]);
      },
    });
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  const historyItems = history as Array<{ id: number; role: string; content: string; createdAt: string }> | undefined;

  return (
    <Shell>
      <div className="flex h-screen flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border flex items-center gap-3 flex-shrink-0">
          <div className="w-8 h-8 rounded-md bg-violet-400/10 flex items-center justify-center">
            <Bot className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <h1 className="text-sm font-semibold">Document Q&A</h1>
            <p className="text-xs text-muted-foreground">Ask questions about your uploaded documents</p>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Chat area */}
          <div className="flex-1 flex flex-col">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="w-12 h-12 rounded-xl bg-violet-400/10 flex items-center justify-center mb-3">
                    <Bot className="w-6 h-6 text-violet-400" />
                  </div>
                  <p className="text-sm font-medium text-foreground">Ask anything about your documents</p>
                  <p className="text-xs text-muted-foreground mt-1">Upload documents first for best results</p>
                </div>
              )}
              {messages.map((msg, i) => (
                <div key={i} data-testid={`message-${msg.role}-${i}`} className={cn("flex gap-3", msg.role === "user" ? "flex-row-reverse" : "")}>
                  <div className={cn("w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0", msg.role === "user" ? "bg-primary/20" : "bg-violet-400/15")}>
                    {msg.role === "user" ? <User className="w-3.5 h-3.5 text-primary" /> : <Bot className="w-3.5 h-3.5 text-violet-400" />}
                  </div>
                  <div className={cn("max-w-2xl", msg.role === "user" ? "items-end" : "items-start")}>
                    <div className={cn("px-4 py-2.5 rounded-lg text-sm", msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground")}>
                      {msg.content}
                    </div>
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        <BookOpen className="w-3 h-3 text-muted-foreground" />
                        {msg.sources.map(s => (
                          <span key={s} className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {askMutation.isPending && (
                <div className="flex gap-3">
                  <div className="w-7 h-7 rounded-full bg-violet-400/15 flex items-center justify-center">
                    <Bot className="w-3.5 h-3.5 text-violet-400" />
                  </div>
                  <div className="bg-secondary px-4 py-3 rounded-lg">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "0ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "150ms" }} />
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-2">
                <Textarea
                  data-testid="input-chat-question"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask a question about your documents..."
                  rows={2}
                  className="flex-1 resize-none"
                />
                <Button data-testid="button-send-chat" onClick={handleSend} disabled={!input.trim() || askMutation.isPending} size="sm" className="self-end">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1.5">Press Enter to send, Shift+Enter for new line</p>
            </div>
          </div>

          {/* History sidebar */}
          <div className="w-56 border-l border-border overflow-y-auto p-3">
            <p className="text-xs font-medium text-muted-foreground mb-2 px-1">History</p>
            {!historyItems || historyItems.filter(m => m.role === "user").length === 0 ? (
              <p className="text-xs text-muted-foreground px-1">No history yet</p>
            ) : (
              <div className="space-y-1">
                {historyItems.filter(m => m.role === "user").slice(0, 15).map(m => (
                  <div key={m.id} className="px-2 py-1.5 rounded text-xs text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer transition-colors truncate">
                    {m.content}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
