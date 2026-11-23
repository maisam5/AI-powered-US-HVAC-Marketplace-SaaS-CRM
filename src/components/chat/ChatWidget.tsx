"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, MessageSquare, Send, RotateCcw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useChat } from "@/hooks/use-chat";
import { ChatBubble } from "./ChatBubble";
import { TypingIndicator } from "./TypingIndicator";
import { QuickReplies } from "./QuickReplies";

interface ChatWidgetProps {
  businessSlug: string;
  businessName: string;
  businessAddress: string;
  timezone: string;
}

const DEFAULT_QUICK_REPLIES = [
  "My AC is not cooling",
  "Furnace won't turn on",
  "Book seasonal maintenance",
  "Do you have slots tomorrow?",
];

export function ChatWidget({
  businessSlug,
  businessName,
  businessAddress,
  timezone,
}: ChatWidgetProps) {
  const [input, setInput] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const {
    messages,
    isLoading,
    messagesLeft,
    rateLimitError,
    sendMessage,
    retryMessage,
    resetChat,
  } = useChat(businessSlug, businessName);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading, mobileOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || Boolean(rateLimitError)) return;
    const text = input;
    setInput("");
    await sendMessage(text);
  };

  const chatBody = (
    <div className="flex h-full min-h-0 flex-col">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-primary px-4 py-3.5 text-primary-foreground rounded-t-2xl">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Bot className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-white">Book with AI</h2>
            <p className="truncate text-[11px] text-teal-100">
              Instant scheduling · {businessName}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {messagesLeft !== null && (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white">
              {messagesLeft} left
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={resetChat}
            title="Start new conversation"
            aria-label="Start new conversation"
            className="text-white/80 hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 bg-card"
        aria-live="polite"
      >
        {messages.map((msg) => (
          <ChatBubble
            key={msg.id}
            message={msg}
            businessName={businessName}
            businessAddress={businessAddress}
            timezone={timezone}
            onRetry={retryMessage}
          />
        ))}

        {isLoading && <TypingIndicator />}

        {messages.length <= 1 && !isLoading && (
          <div className="pt-2">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Suggested prompts
            </p>
            <QuickReplies
              options={DEFAULT_QUICK_REPLIES}
              onSelect={(opt) => sendMessage(opt)}
              disabled={isLoading || Boolean(rateLimitError)}
            />
          </div>
        )}
      </div>

      {/* Rate Limit Banner */}
      {rateLimitError && (
        <div
          role="alert"
          className="mx-3 mb-2 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900"
        >
          <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{rateLimitError}</span>
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 items-center gap-2 border-t border-border bg-card p-3 rounded-b-2xl"
      >
        <Input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            rateLimitError
              ? "Message limit reached"
              : "Describe your HVAC issue or pick a time..."
          }
          disabled={isLoading || Boolean(rateLimitError)}
          aria-label="Chat message"
          className="h-10 rounded-xl bg-background/60"
        />
        <Button
          type="submit"
          size="icon"
          disabled={isLoading || !input.trim() || Boolean(rateLimitError)}
          aria-label="Send message"
          className="size-10 shrink-0 rounded-xl bg-accent text-accent-foreground hover:bg-accent/90"
        >
          <Send className="size-4" aria-hidden="true" />
        </Button>
      </form>
    </div>
  );

  return (
    <>
      {/* Desktop Docked Card */}
      <aside
        aria-label="AI booking assistant"
        className="hidden lg:flex lg:sticky lg:top-22 lg:h-[min(600px,calc(100dvh-7rem))] lg:min-h-[420px] lg:flex-col lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border lg:bg-card lg:shadow-md"
      >
        {chatBody}
      </aside>

      {/* Mobile & Tablet Floating Action Button + Responsive Sheet */}
      <div className="fixed right-4 bottom-5 z-40 lg:hidden">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger
            render={
              <Button
                size="lg"
                className="h-12 gap-2 rounded-full bg-accent px-5 text-accent-foreground shadow-lg hover:bg-accent/90 font-semibold sm:h-13"
              />
            }
          >
            <MessageSquare className="size-5" aria-hidden="true" />
            Book with AI
          </SheetTrigger>
          <SheetContent
            side="bottom"
            showCloseButton={true}
            className="mx-auto h-[90dvh] w-full max-w-2xl rounded-t-2xl p-0 gap-0 overflow-hidden"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>Book with AI - {businessName}</SheetTitle>
            </SheetHeader>
            {chatBody}
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
