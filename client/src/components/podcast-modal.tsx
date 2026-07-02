import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, Download, Eye, X, Mic, Users } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { AIModel, PodcastMode } from "@shared/schema";

interface PodcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourceText: string;
  chunkIndex?: number | null;
  selectedModel: AIModel;
}

interface PodcastResult {
  id: number;
  script: string;
  mode: PodcastMode;
  audioUrl: string;
  timestamp: Date;
}

export default function PodcastModal({ isOpen, onClose, sourceText, chunkIndex, selectedModel }: PodcastModalProps) {
  const [mode, setMode] = useState<PodcastMode>("single");
  const [currentPodcast, setCurrentPodcast] = useState<PodcastResult | null>(null);
  const [showFullScript, setShowFullScript] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const generatePodcastMutation = useMutation({
    mutationFn: async (data: {
      sourceText: string;
      mode: PodcastMode;
      model: AIModel;
      chunkIndex?: number | null;
    }) => {
      const response = await apiRequest("/api/generate-podcast", {
        method: "POST",
        body: JSON.stringify(data),
      });

      return response.json();
    },
    onSuccess: (data) => {
      const podcast = data.podcast || data;
      setCurrentPodcast(podcast);
      queryClient.invalidateQueries({ queryKey: ["/api/podcasts"] });
      toast({
        title: "Podcast Created",
        description: "Your podcast has been generated successfully!",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate podcast",
        variant: "destructive",
      });
    }
  });

  const handleGenerate = () => {
    const data: any = {
      sourceText,
      mode,
      model: selectedModel,
    };

    if (chunkIndex !== null && chunkIndex !== undefined) {
      data.chunkIndex = chunkIndex;
    }

    generatePodcastMutation.mutate(data);
  };

  const handleDownloadAudio = () => {
    if (!currentPodcast) return;
    const a = document.createElement("a");
    a.href = currentPodcast.audioUrl;
    a.download = `podcast_${currentPodcast.id}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadScript = () => {
    if (!currentPodcast) return;

    let content = `Podcast Script - Generated on ${new Date(currentPodcast.timestamp).toLocaleString()}\n\n`;
    content += `Mode: ${currentPodcast.mode === "two" ? "Two-Person Dialogue" : "Single Narrator"}\n\n`;
    content += currentPodcast.script;

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `podcast_script_${currentPodcast.id}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const resetForm = () => {
    setCurrentPodcast(null);
    setMode("single");
    setShowFullScript(false);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              Generate Podcast
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 flex gap-6 overflow-hidden">
            {/* Left side - Form */}
            <div className="w-1/2 flex flex-col gap-4">
              <div className="bg-blue-50 p-3 rounded-lg">
                <div className="text-sm font-medium text-blue-900 mb-2">Source Text Preview</div>
                <div className="text-xs text-blue-700 max-h-20 overflow-y-auto">
                  {sourceText.substring(0, 200)}...
                </div>
                {chunkIndex !== null && chunkIndex !== undefined && (
                  <div className="text-xs text-blue-600 mt-1">
                    Chunk {chunkIndex + 1}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <Label>Podcast Mode</Label>
                <RadioGroup value={mode} onValueChange={(value) => setMode(value as PodcastMode)}>
                  <div className="flex items-center space-x-2 border rounded-lg p-3">
                    <RadioGroupItem value="single" id="mode-single" />
                    <Label htmlFor="mode-single" className="flex items-center gap-2 cursor-pointer flex-1">
                      <Mic className="w-4 h-4 text-indigo-600" />
                      <div>
                        <div className="font-medium text-sm">Single Narrator</div>
                        <div className="text-xs text-muted-foreground">One host narrates the content</div>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 border rounded-lg p-3">
                    <RadioGroupItem value="two" id="mode-two" />
                    <Label htmlFor="mode-two" className="flex items-center gap-2 cursor-pointer flex-1">
                      <Users className="w-4 h-4 text-purple-600" />
                      <div>
                        <div className="font-medium text-sm">Two-Person Dialogue</div>
                        <div className="text-xs text-muted-foreground">A host and guest discuss the content</div>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Button
                  onClick={handleGenerate}
                  disabled={generatePodcastMutation.isPending || !sourceText.trim()}
                  className="w-full"
                >
                  {generatePodcastMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating Podcast...
                    </>
                  ) : (
                    "Generate Podcast"
                  )}
                </Button>

                {currentPodcast && (
                  <div className="space-y-2">
                    <audio controls src={currentPodcast.audioUrl} className="w-full" />
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadAudio}
                        className="flex-1"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download Audio
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadScript}
                        className="flex-1"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download Script
                      </Button>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowFullScript(true)}
                      className="w-full"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View Full Script
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={resetForm}
                      className="w-full"
                    >
                      Create Another Podcast
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Right side - Preview */}
            <div className="w-1/2 border-l pl-6">
              <div className="font-medium mb-3">Script Preview</div>
              <ScrollArea className="h-full">
                {currentPodcast && currentPodcast.script ? (
                  <div className="space-y-4">
                    <div className="bg-gray-50 p-3 rounded text-sm">
                      <div className="font-medium">Generated on:</div>
                      <div>{new Date(currentPodcast.timestamp).toLocaleString()}</div>
                    </div>

                    <div className="whitespace-pre-wrap text-sm leading-relaxed">
                      {currentPodcast.script.substring(0, 1000)}
                      {currentPodcast.script.length > 1000 && "..."}
                    </div>
                  </div>
                ) : (
                  <div className="text-gray-500 text-center py-8">
                    Choose a podcast mode and click "Generate Podcast" to see a preview
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Full Script Viewer Modal */}
      {showFullScript && currentPodcast && currentPodcast.script && (
        <Dialog open={showFullScript} onOpenChange={() => setShowFullScript(false)}>
          <DialogContent className="max-w-5xl h-[90vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center justify-between">
                Complete Podcast Script
                <Button variant="ghost" size="sm" onClick={() => setShowFullScript(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </DialogTitle>
            </DialogHeader>

            <div className="flex-1 overflow-hidden flex flex-col gap-4">
              <audio controls src={currentPodcast.audioUrl} className="w-full" />
              <div className="flex-1 overflow-y-auto">
                <div className="bg-gray-50 p-4 rounded mb-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Generated:</span> {new Date(currentPodcast.timestamp).toLocaleString()}
                    </div>
                    <div>
                      <span className="font-medium">Mode:</span> {currentPodcast.mode === "two" ? "Two-Person Dialogue" : "Single Narrator"}
                    </div>
                  </div>
                </div>

                <div className="whitespace-pre-wrap leading-relaxed">
                  {currentPodcast.script}
                </div>
              </div>
            </div>

            <div className="flex gap-2 mt-4">
              <Button onClick={handleDownloadAudio} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Download Audio
              </Button>
              <Button onClick={handleDownloadScript} variant="outline">
                <Download className="w-4 h-4 mr-2" />
                Download Script
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
