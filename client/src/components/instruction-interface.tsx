import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ChevronDown, Maximize2, MessageCircle, Minimize2, Send } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import VoiceRecorder from "@/components/voice-recorder";
import type { AIModel } from "@shared/schema";

interface InstructionInterfaceProps {
  selectedModel: AIModel;
  mathMode?: boolean;
  initialQuestion?: string;
  onQuestionProcessed?: () => void;
}

export default function InstructionInterface({ selectedModel, mathMode = true, initialQuestion, onQuestionProcessed }: InstructionInterfaceProps) {
  const [instruction, setInstruction] = useState("");
  const [response, setResponse] = useState("");
  const [showResponse, setShowResponse] = useState(false);
  const [isMinimized, setIsMinimized] = useState(true);
  const [isCompact, setIsCompact] = useState(true);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Auto-fill with highlighted text question
  useEffect(() => {
    if (initialQuestion) {
      setInstruction(initialQuestion);
      setIsMinimized(false);
      if (onQuestionProcessed) {
        onQuestionProcessed();
      }
    }
  }, [initialQuestion, onQuestionProcessed]);

  const instructionMutation = useMutation({
    mutationFn: async (data: { instruction: string; model: AIModel }) => {
      const response = await apiRequest("/api/instruction", {
        method: "POST",
        body: JSON.stringify(data)
      });
      return response.json();
    },
    onSuccess: async (data) => {
      // Show the response directly in the instruction interface
      setResponse(data.response);
      setShowResponse(true);
      setInstruction("");
      
      toast({
        title: "Response Ready",
        description: "Your AI response is displayed below",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!instruction.trim()) return;
    
    instructionMutation.mutate({
      instruction: instruction.trim(),
      model: selectedModel,
    });
  };

  return isMinimized ? (
    <div className="fixed bottom-4 right-4 z-40">
      <Button
        type="button"
        onClick={() => setIsMinimized(false)}
        className="shadow-lg"
        aria-label="Open AI instructions"
      >
        <MessageCircle className="mr-2 h-4 w-4" />
        {showResponse ? "AI response" : "Ask AI"}
      </Button>
    </div>
  ) : (
    <section className="fixed bottom-4 right-4 z-40 flex max-h-[70vh] w-[min(42rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
      <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <h2 className="font-inter font-semibold text-sm text-foreground">
          AI Instruction Interface
        </h2>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsCompact((compact) => !compact)}
            aria-label={isCompact ? "Increase instruction box size" : "Reduce instruction box size"}
            title={isCompact ? "Larger input" : "Smaller input"}
            className="h-8 px-2 text-xs"
          >
            {isCompact ? <Maximize2 className="mr-1 h-3.5 w-3.5" /> : <Minimize2 className="mr-1 h-3.5 w-3.5" />}
            {isCompact ? "Larger" : "Smaller"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setIsMinimized(true)}
            aria-label="Minimize AI instructions"
            title="Minimize"
            className="h-8 w-8"
          >
            <ChevronDown className="h-4 w-4" />
          </Button>
        </div>
      </header>
      <div className="space-y-3 overflow-y-auto p-3 sm:p-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <Textarea
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (instruction.trim() && !instructionMutation.isPending) {
                  handleSubmit(e);
                }
              }
            }}
            className={`w-full max-h-[30vh] min-h-14 resize-y focus:ring-2 focus:ring-blue-500 ${isCompact ? "h-14" : "h-28"}`}
            placeholder="Ask a question, give a command, or modify the content..."
          />
          <div className="flex justify-between items-center gap-3">
            <VoiceRecorder
              onTranscription={(text) => setInstruction(prev => prev + (prev ? ' ' : '') + text)}
              disabled={instructionMutation.isPending}
            />
            <Button
              type="submit"
              disabled={!instruction.trim() || instructionMutation.isPending}
              className="flex items-center space-x-2"
            >
              <Send className="w-4 h-4" />
              <span>{instructionMutation.isPending ? "Processing..." : "Send Instruction"}</span>
            </Button>
          </div>
        </form>

        {showResponse && (
          <div className="p-4 bg-muted rounded-lg border">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold text-foreground">AI Response:</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowResponse(false)}
                className="text-xs"
              >
                Close
              </Button>
            </div>
            <div className="text-sm text-muted-foreground whitespace-pre-wrap">
              {response}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
