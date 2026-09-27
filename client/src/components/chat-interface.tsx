import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ChevronDown, Maximize2, MessageCircle, Send, Bot, User, Download, Mail, Copy, Printer, Lock, Trash2 } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

import { copyToClipboard, downloadPDF, emailContent } from "@/lib/export-utils";
import { renderMathInElement, renderMathString } from "@/lib/math-renderer";
import type { AIModel, ChatMessage } from "@shared/schema";

interface ChatInterfaceProps {
  selectedModel: AIModel;
  mathMode?: boolean;
  selectedText?: string;
  onSelectedTextUsed?: () => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ChatInterface({ selectedModel, mathMode = true, selectedText, onSelectedTextUsed, isOpen, onOpenChange }: ChatInterfaceProps) {
  const [message, setMessage] = useState("");
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [emailAddress, setEmailAddress] = useState("");
  const [contentToEmail, setContentToEmail] = useState("");
  const [chatWidth, setChatWidth] = useState(384);
  const [chatHeight, setChatHeight] = useState<number | null>(null);
  const [inputHeight, setInputHeight] = useState(80);
  const panelRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ axis: "width" | "height"; startX: number; startY: number; width: number; height: number } | null>(null);
  const inputDragRef = useRef<{ startY: number; height: number } | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (selectedText?.trim()) onOpenChange(true);
  }, [selectedText, onOpenChange]);

  const { data: chatHistory = [], refetch } = useQuery({
    queryKey: ["/api/chat/history"],
    refetchInterval: 5000,
  });

  // No need for additional math rendering since we process it in renderMessageContent

  // Function to process math content based on mode
  const processContentForMathMode = (content: string) => {
    if (!mathMode) {
      // Remove LaTeX notation when math mode is off
      return content
        .replace(/\$\$([^$]+)\$\$/g, '$1') // Remove display math delimiters
        .replace(/\$([^$]+)\$/g, '$1') // Remove inline math delimiters
        .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)') // Convert sqrt notation
        .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)') // Convert fractions
        .replace(/\\text\{([^}]+)\}/g, '$1') // Remove text commands
        .replace(/\\mathbb\{([^}]+)\}/g, '$1') // Remove mathbb
        .replace(/\\forall/g, 'for all') // Convert universal quantifier
        .replace(/\\Rightarrow/g, 'implies') // Convert implication
        .replace(/\\ldots/g, '...') // Convert ellipsis
        .replace(/\\times/g, '×'); // Convert multiplication
    }
    return content;
  };

  // Function to render markdown-style text
  const renderMessageContent = (content: string) => {
    // Process content based on math mode first
    const processedContent = processContentForMathMode(content);
    
    // If math mode is enabled, process LaTeX notation
    let mathProcessedContent = processedContent;
    if (mathMode) {
      // Replace display math blocks
      mathProcessedContent = mathProcessedContent.replace(/\$\$([^$]+)\$\$/g, (match, latex) => {
        if (!match || !latex) return match || '';
        return renderMathString(latex, true);
      });
      // Replace inline math
      mathProcessedContent = mathProcessedContent.replace(/\$([^$]+)\$/g, (match, latex) => {
        if (!match || !latex) return match || '';
        return renderMathString(latex, false);
      });
    }
    
    // Convert markdown-style formatting to HTML
    let formattedContent = mathProcessedContent
      // Bold text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      // Headers
      .replace(/^### (.*$)/gm, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>')
      .replace(/^## (.*$)/gm, '<h2 class="text-xl font-semibold mt-4 mb-2">$1</h2>')
      .replace(/^# (.*$)/gm, '<h1 class="text-2xl font-bold mt-4 mb-2">$1</h1>')
      // Code blocks (multiline)
      .replace(/```[\s\S]*?```/g, (match) => {
        if (!match) return '';
        const codeContent = match.replace(/```/g, '');
        return `<pre class="bg-gray-100 p-2 rounded text-sm my-2 overflow-x-auto"><code>${codeContent}</code></pre>`;
      })
      // Inline code
      .replace(/`(.*?)`/g, '<code class="bg-gray-100 px-1 py-0.5 rounded text-sm">$1</code>')
      // Line breaks
      .replace(/\n\n/g, '<br/><br/>')
      .replace(/\n/g, '<br/>');

    return { __html: formattedContent };
  };

  const chatMutation = useMutation({
    mutationFn: async (data: { message: string; model: AIModel }) => {
      const response = await apiRequest("/api/chat", {
        method: "POST",
        body: JSON.stringify(data)
      });
      return response.json();
    },
    onSuccess: () => {
      setMessage("");
      refetch();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const clearChatMutation = useMutation({
    mutationFn: () => 
      apiRequest("/api/chat/clear", {
        method: "DELETE",
      }),
    onSuccess: () => {
      refetch();
      toast({ title: "Chat history cleared" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Clear Chat Error", 
        description: error?.message || "Failed to clear chat",
        variant: "destructive" 
      });
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    

    
    let finalMessage = message.trim();
    
    // If there's selected text, prepend it as context
    if (selectedText) {
      finalMessage = `About this highlighted passage: "${selectedText}"\n\n${finalMessage}`;
      onSelectedTextUsed?.();
    }
    
    chatMutation.mutate({
      message: finalMessage,
      model: selectedModel,
    });
  };

  const handleCopy = async (content: string) => {
    const success = await copyToClipboard(content);
    if (success) {
      toast({ title: "Copied to clipboard" });
    } else {
      toast({ title: "Failed to copy", variant: "destructive" });
    }
  };

  const handleDownloadPDF = async (content: string) => {
    try {
      await downloadPDF(content);
      toast({ title: "PDF generation initiated - check print dialog" });
    } catch (error) {
      toast({ title: "Failed to generate PDF", variant: "destructive" });
    }
  };

  const handlePrintResponse = (content: string) => {
    // Create a formatted print window for this specific response
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast({ title: "Popup blocked. Please allow popups for printing.", variant: "destructive" });
      return;
    }

    const timestamp = new Date().toLocaleString();
    
    // Process content with math notation
    let processedContent = content
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/^### (.*$)/gm, '<h3>$1</h3>')
      .replace(/^## (.*$)/gm, '<h2>$1</h2>')
      .replace(/^# (.*$)/gm, '<h1>$1</h1>')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n/g, '<br>');

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>AI Response - Living Book</title>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
        <script src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script>
        <script src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js"></script>
        <style>
          @page { margin: 1in; size: letter; }
          body { font-family: Georgia, serif; font-size: 12pt; line-height: 1.6; color: #333; }
          .header { border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px; }
          .title { font-size: 18pt; font-weight: bold; margin: 0; }
          .timestamp { font-size: 10pt; color: #666; margin: 5px 0 0 0; }
          .content { text-align: justify; }
          .katex { font-size: 1em !important; }
          .katex-display { margin: 1em 0 !important; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">AI Response - Dictionary of Analytic Philosophy</h1>
          <p class="timestamp">Generated: ${timestamp}</p>
        </div>
        <div class="content" id="math-content">${processedContent}</div>
        <script>
          document.addEventListener("DOMContentLoaded", function() {
            renderMathInElement(document.getElementById('math-content'), {
              delimiters: [
                {left: '$$', right: '$$', display: true},
                {left: '$', right: '$', display: false}
              ],
              throwOnError: false
            });
            setTimeout(() => window.print(), 500);
          });
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const openEmailDialog = (content: string) => {
    setContentToEmail(content);
    setEmailDialogOpen(true);
  };

  const handleSendEmail = async () => {
    if (!emailAddress) {
      toast({ title: "Please enter an email address", variant: "destructive" });
      return;
    }

    try {
      await emailContent(contentToEmail, emailAddress, "AI Response from Living Book");
      toast({ title: "Email sent successfully" });
      setEmailAddress("");
      setEmailDialogOpen(false);
    } catch (error) {
      toast({ title: "Failed to send email", variant: "destructive" });
    }
  };

  const startResize = (event: React.PointerEvent<HTMLDivElement>, axis: "width" | "height") => {
    const bounds = panelRef.current?.getBoundingClientRect();
    if (!bounds) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { axis, startX: event.clientX, startY: event.clientY, width: bounds.width, height: bounds.height };
  };

  const resize = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.axis === "width") {
      setChatWidth(Math.round(Math.min(Math.max(260, window.innerWidth - 16), Math.max(260, drag.width + drag.startX - event.clientX))));
    } else {
      setChatHeight(Math.round(Math.min(Math.max(300, window.innerHeight - 64), Math.max(300, drag.height + event.clientY - drag.startY))));
    }
  };

  const startInputResize = (event: React.PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    inputDragRef.current = { startY: event.clientY, height: inputHeight };
  };

  const resizeInput = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = inputDragRef.current;
    if (!drag) return;
    const panelHeight = panelRef.current?.clientHeight ?? window.innerHeight - 64;
    const maximum = Math.max(80, Math.min(window.innerHeight * 0.55, panelHeight - 170));
    setInputHeight(Math.round(Math.min(maximum, Math.max(56, drag.height + drag.startY - event.clientY))));
  };

  if (!isOpen) {
    return (
      <Button
        type="button"
        variant="outline"
        onClick={() => onOpenChange(true)}
        className="fixed right-3 top-1/2 z-40 h-11 rounded-full bg-card px-3 shadow-lg"
        aria-label="Open AI chat"
      >
        <MessageCircle className="mr-2 h-4 w-4" />
        Chat
      </Button>
    );
  }

  return (
    <aside
      ref={panelRef}
      className="fixed right-0 top-16 z-40 h-[calc(100vh-4rem)] border-l border-border bg-card shadow-2xl"
      style={{ width: `min(${chatWidth}px, calc(100vw - 1rem))`, height: chatHeight === null ? undefined : `min(${chatHeight}px, calc(100vh - 4rem))` }}
    >
      <div
        role="separator"
        aria-label="Resize chat width"
        aria-orientation="vertical"
        tabIndex={0}
        title="Drag to resize chat width"
        className="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize touch-none hover:bg-primary/20 focus:bg-primary/20 focus:outline-none"
        onPointerDown={(event) => startResize(event, "width")}
        onPointerMove={resize}
        onPointerUp={() => { dragRef.current = null; }}
        onPointerCancel={() => { dragRef.current = null; }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          setChatWidth((width) => Math.min(window.innerWidth - 16, Math.max(260, width + (event.key === "ArrowLeft" ? 24 : -24))));
        }}
      >
        <span aria-hidden="true" className="absolute left-0 top-1/2 h-16 w-1 -translate-y-1/2 rounded-r bg-border group-hover:bg-primary" />
      </div>
      <div
        role="separator"
        aria-label="Resize chat height"
        aria-orientation="horizontal"
        tabIndex={0}
        title="Drag to resize chat height"
        className="absolute inset-x-0 bottom-0 z-10 h-2 cursor-ns-resize touch-none hover:bg-primary/20 focus:bg-primary/20 focus:outline-none"
        onPointerDown={(event) => startResize(event, "height")}
        onPointerMove={resize}
        onPointerUp={() => { dragRef.current = null; }}
        onPointerCancel={() => { dragRef.current = null; }}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          setChatHeight((height) => Math.min(window.innerHeight - 64, Math.max(300, (height ?? panelRef.current?.clientHeight ?? 300) + (event.key === "ArrowDown" ? 24 : -24))));
        }}
      >
        <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-1 w-16 -translate-x-1/2 rounded-t bg-border" />
      </div>
      <div className="flex h-full flex-col overflow-hidden">
        {/* Chat Header */}
        <div className="bg-muted px-4 py-3 border-b border-border">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-inter font-semibold text-sm text-foreground flex items-center">
                <MessageCircle className="text-primary mr-2 w-4 h-4" />
                AI Chat
              </h3>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => { setChatWidth(384); setChatHeight(null); }}
                aria-label="Reset chat size"
                title="Reset chat size"
                className="h-8 w-8"
              >
                <Maximize2 className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                aria-label="Minimize AI chat"
                title="Minimize chat"
                className="h-8 w-8"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => clearChatMutation.mutate()}
                disabled={clearChatMutation.isPending}
                aria-label="Clear chat history"
                title="Clear chat"
                className="h-8 w-8 text-red-600 hover:text-red-800"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <ScrollArea className="flex-1 overflow-y-auto min-h-0">
          <div className="p-4 space-y-4">
            {(chatHistory as ChatMessage[]).map((chat: ChatMessage) => (
                <div key={chat.id} className="space-y-2">
                  {/* User Message */}
                  <div className="bg-muted rounded-lg p-3 ml-8">
                    <div className="flex items-start space-x-2">
                      <User className="text-muted-foreground mt-1 w-4 h-4" />
                      <div className="flex-1">
                        <p className="text-base text-foreground">{chat.message}</p>
                      </div>
                    </div>
                  </div>

                  {/* AI Response */}
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="flex items-start space-x-2">
                      <Bot className="text-primary mt-1 w-4 h-4" />
                      <div className="flex-1">
                        <div 
                          className={`text-lg text-foreground prose prose-lg max-w-none chat-response ${mathMode ? 'math-enabled' : 'math-disabled'}`}
                          dangerouslySetInnerHTML={renderMessageContent(chat.response)}
                        />
                        {/* Export Controls */}
                        <div className="flex items-center space-x-2 mt-3 pt-2 border-t border-blue-200">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePrintResponse(chat.response)}
                            className="text-xs text-blue-600 hover:text-blue-800 p-1 h-auto"
                          >
                            <Printer className="w-3 h-3 mr-1" />
                            Print/PDF
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownloadPDF(chat.response)}
                            className="text-xs text-blue-600 hover:text-blue-800 p-1 h-auto"
                          >
                            <Download className="w-3 h-3 mr-1" />
                            Save PDF
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEmailDialog(chat.response)}
                            className="text-xs text-blue-600 hover:text-blue-800 p-1 h-auto"
                          >
                            <Mail className="w-3 h-3 mr-1" />
                            Email
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopy(chat.response)}
                            className="text-xs text-blue-600 hover:text-blue-800 p-1 h-auto"
                          >
                            <Copy className="w-3 h-3 mr-1" />
                            Copy
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
        </ScrollArea>

        {/* Chat Input Form */}
        <div className="p-4 border-t border-border bg-card">
          {selectedText && (
            <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
              <div className="text-xs text-blue-600 dark:text-blue-400 font-medium mb-1">
                Selected text:
              </div>
              <div className="text-xs text-muted-foreground truncate">
                "{selectedText.substring(0, 100)}..."
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onSelectedTextUsed}
                className="text-xs text-blue-600 hover:text-blue-800 p-0 h-auto mt-1"
              >
                Clear selection
              </Button>
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-3">
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={selectedText ? "Ask about the selected text..." : "Ask a question about the document..."}
              aria-label="Chat message"
              className="min-h-[56px] resize-none overflow-auto text-sm"
              style={{ height: inputHeight, maxHeight: chatHeight === null ? "55vh" : Math.max(80, chatHeight - 170) }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
            />
            <div
              role="separator"
              aria-label="Resize chat input box"
              aria-orientation="horizontal"
              tabIndex={0}
              title="Drag up or down to resize the chat input"
              className="flex h-5 cursor-ns-resize touch-none items-center justify-center gap-2 rounded text-[10px] text-muted-foreground hover:bg-muted focus:bg-muted focus:outline-none"
              onPointerDown={startInputResize}
              onPointerMove={resizeInput}
              onPointerUp={() => { inputDragRef.current = null; }}
              onPointerCancel={() => { inputDragRef.current = null; }}
              onKeyDown={(event) => {
                if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
                event.preventDefault();
                const maximum = Math.max(80, (panelRef.current?.clientHeight ?? window.innerHeight - 64) - 170);
                setInputHeight((height) => Math.min(maximum, Math.max(56, height + (event.key === "ArrowUp" ? 20 : -20))));
              }}
            >
              <span aria-hidden="true" className="h-1 w-8 rounded bg-border" />
              Drag to resize input
            </div>
            <div className="flex justify-end">
              <Button 
                type="submit" 
                disabled={!message.trim() || chatMutation.isPending}
                size="sm"
                className="flex items-center space-x-2"
              >
                {chatMutation.isPending ? (
                  <>
                    <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3 h-3" />
                    <span>Send</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {/* Email Dialog */}
      <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Email AI Response</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground">Email Address:</label>
              <Input
                type="email"
                placeholder="your-email@example.com"
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Content Preview:</label>
              <div className="mt-1 p-3 bg-muted rounded text-xs max-h-32 overflow-y-auto">
                {contentToEmail.substring(0, 200)}...
              </div>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setEmailDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSendEmail} disabled={!emailAddress}>
                Send Email
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </aside>
  );
}