import { MessageSquareQuote, Star } from "lucide-react";
import type { ReviewItem } from "@/types/api";
import { formatRelativeTime } from "@/lib/time";

interface ReviewsListProps {
  reviews: ReviewItem[];
}

export function ReviewsList({ reviews }: ReviewsListProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-card-foreground">
        <MessageSquareQuote className="size-5 text-primary" aria-hidden="true" />
        Customer Reviews ({reviews.length})
      </h2>

      {reviews.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No customer reviews yet.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-border/80 bg-background/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-card-foreground">
                  {rev.author_name}
                </p>
                <span className="text-xs text-muted-foreground">
                  {formatRelativeTime(rev.created_at)}
                </span>
              </div>
              <div
                className="mt-1 flex items-center gap-0.5"
                aria-label={`${rev.rating} out of 5 stars`}
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`size-3.5 ${
                      i < rev.rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-border"
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
