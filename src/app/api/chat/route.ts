import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { errorJson, handleApiError, sanitizeText } from "@/lib/errors";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { runChatTurn } from "@/lib/gemini";

const MAX_SESSION_MESSAGES = 15;

const chatSchema = z.object({
  businessSlug: z.string().min(1),
  sessionId: z.string().min(4).max(120),
  message: z.string().min(1).max(1000),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    checkRateLimit(
      `chat-ip:${ip}`,
      30,
      60 * 60 * 1000,
      "Too many chat requests from your IP. Please try again later."
    );

    const body = await req.json();
    const parsed = chatSchema.parse(body);
    const cleanMessage = sanitizeText(parsed.message);

    const [business] = await db
      .select()
      .from(schema.businesses)
      .where(eq(schema.businesses.slug, parsed.businessSlug))
      .limit(1);

    if (!business) {
      return errorJson("Business not found", "NOT_FOUND", 404);
    }

    let [conversation] = await db
      .select()
      .from(schema.conversations)
      .where(
        and(
          eq(schema.conversations.businessId, business.id),
          eq(schema.conversations.sessionId, parsed.sessionId)
        )
      )
      .limit(1);

    if (!conversation) {
      [conversation] = await db
        .insert(schema.conversations)
        .values({
          businessId: business.id,
          sessionId: parsed.sessionId,
          messageCount: 0,
        })
        .returning();
    }

    if (conversation.messageCount >= MAX_SESSION_MESSAGES) {
      return errorJson(
        "You have reached the maximum messages for this chat session. Please call the business directly.",
        "SESSION_MESSAGE_LIMIT",
        429
      );
    }

    const nextCount = conversation.messageCount + 1;
    await db
      .update(schema.conversations)
      .set({ messageCount: nextCount })
      .where(eq(schema.conversations.id, conversation.id));

    const result = await runChatTurn({
      business,
      conversation: { ...conversation, messageCount: nextCount },
      userMessage: cleanMessage,
    });

    return NextResponse.json({
      reply: result.reply,
      booking: result.booking,
      messagesLeft: Math.max(0, MAX_SESSION_MESSAGES - nextCount),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
