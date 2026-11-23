"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LocalChatMessage } from "@/hooks/use-chat";
import { BookingConfirmationCard } from "./BookingConfirmationCard";
import { cn } from "cn";

interface ChatBubbleProps {
  message: LocalChatMessage;
  businessName: string;
  businessAddress: string;
  timezone: string;
  onRetry?: (id: string, text: string) => void;
}

export function ChatBubble({
  message,
  businessName,
  businessAddress,
  timezone,
  onRetry,
}: ChatBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex flex-col",
        isUser ? "items-end" : "items-start"
      )}
    >
      <div
        className={cn(
          "max-w-[88%] break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
          isUser
            ? "rounded-br-sm bg-primary text-primary-foreground"
            : message.failed
              ? "rounded-bl-sm border border-red-200 bg-red-50 text-red-900"
              : "rounded-bl-sm border border-border bg-background text-card-foreground"
        )}
      >
        {message.content}
      </div>

      {message.failed && message.retryText && onRetry && (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          onClick={() => onRetry(message.id, message.retryText!)}
          className="mt-1 gap-1 text-xs text-red-700 hover:text-red-900"
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          Retry message
        </Button>
      )}

      {message.booking && (
        <div className="w-full max-w-[95%]">
          <BookingConfirmationCard
            booking={message.booking}
            businessName={businessName}
            businessAddress={businessAddress}
            timezone={timezone}
          />
        </div>
      )}
    </div>
  );
}
