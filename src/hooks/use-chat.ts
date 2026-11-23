"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, api, getErrorMessage } from "@/lib/api";
import type { ChatBookingResult } from "@/types/api";

export interface LocalChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
  booking?: ChatBookingResult;
  failed?: boolean;
  retryText?: string;
}

const SESSION_PREFIX = "hvacconnect_chat_session_";

function createFreshSessionId(slug: string): string {
  const fresh =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(`${SESSION_PREFIX}${slug}`, fresh);
  }
  return fresh;
}

export function useChat(businessSlug: string, businessName: string) {
  const [sessionId, setSessionId] = useState<string>("");
  const [messages, setMessages] = useState<LocalChatMessage[]>(() => [
    {
      id: "welcome",
      role: "assistant",
      content: `Hi! I'm the AI scheduling assistant for ${businessName}. Tell me what's going on with your heating or cooling system, and I can check availability and book an appointment for you.`,
      createdAt: new Date().toISOString(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const sendingRef = useRef(false);
  const [messagesLeft, setMessagesLeft] = useState<number | null>(null);
  const [rateLimitError, setRateLimitError] = useState<string | null>(null);

  useEffect(() => {
    setSessionId(createFreshSessionId(businessSlug));
  }, [businessSlug]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading || sendingRef.current) return;
      sendingRef.current = true;

      const sid = sessionId || createFreshSessionId(businessSlug);
      if (!sessionId && sid) setSessionId(sid);

      setRateLimitError(null);
      const userMsg: LocalChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoading(true);

      try {
        const res = await api.sendChatMessage({
          businessSlug,
          sessionId: sid,
          message: trimmed,
        });

        setMessagesLeft(res.messagesLeft);
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            content: res.reply,
            createdAt: new Date().toISOString(),
            booking: res.booking,
          },
        ]);
      } catch (err) {
        if (err instanceof ApiClientError && err.status === 429) {
          setRateLimitError(
            "You've reached the chat message limit for this session. Please call the business directly or try again later."
          );
          setMessagesLeft(0);
        } else {
          const msg = getErrorMessage(err);
          setMessages((prev) => [
            ...prev,
            {
              id: `error-${Date.now()}`,
              role: "assistant",
              content: `Sorry, I couldn't process that right now (${msg}).`,
              createdAt: new Date().toISOString(),
              failed: true,
              retryText: trimmed,
            },
          ]);
        }
      } finally {
        sendingRef.current = false;
        setIsLoading(false);
      }
    },
    [businessSlug, isLoading, sessionId]
  );

  const retryMessage = useCallback(
    async (failedId: string, retryText: string) => {
      setMessages((prev) => prev.filter((m) => m.id !== failedId));
      await sendMessage(retryText);
    },
    [sendMessage]
  );

  const resetChat = useCallback(() => {
    setSessionId(createFreshSessionId(businessSlug));
    setRateLimitError(null);
    setMessagesLeft(null);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: `Hi! I'm the AI scheduling assistant for ${businessName}. How can I help with your HVAC system today?`,
        createdAt: new Date().toISOString(),
      },
    ]);
  }, [businessName, businessSlug]);

  return {
    messages,
    isLoading,
    messagesLeft,
    rateLimitError,
    sendMessage,
    retryMessage,
    resetChat,
  };
}
