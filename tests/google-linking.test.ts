import { describe, expect, it, vi, beforeEach } from "vitest";

const mockState = {
  existingUser: null as null | {
    id: string;
    email: string;
    name: string | null;
    image: string | null;
    role: string;
    googleId: string | null;
  },
  existingBusiness: null as null | {
    id: string;
    onboardingCompleted: boolean;
  },
};

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/slug", () => ({
  generateUniqueSlug: vi.fn().mockResolvedValue("new-hvac-business"),
}));

vi.mock("@/db", () => {
  const schema = {
    users: { email: "email", id: "id" },
    businesses: { ownerId: "owner_id" },
  };

  let selectCall = 0;

  const db = {
    transaction: async (cb: (tx: unknown) => Promise<unknown>) => {
      selectCall = 0;
      const tx = {
        select: () => ({
          from: () => ({
            where: () => ({
              limit: async () => {
                selectCall += 1;
                if (selectCall === 1) {
                  return mockState.existingUser ? [mockState.existingUser] : [];
                }
                return mockState.existingBusiness
                  ? [mockState.existingBusiness]
                  : [];
              },
            }),
          }),
        }),
        update: () => ({
          set: () => ({ where: async () => undefined }),
        }),
        insert: () => ({
          values: (vals: Record<string, unknown>) => ({
            returning: async () => [
              {
                id: vals.ownerId ? "new-biz-1" : "new-user-1",
                email: vals.email ?? "new@example.com",
                name: vals.name ?? "New User",
                image: vals.image ?? null,
              },
            ],
          }),
        }),
      };
      return cb(tx);
    },
  };

  return { db, schema };
});

import { linkOrCreateGoogleUser } from "@/lib/auth-helpers";

describe("linkOrCreateGoogleUser", () => {
  beforeEach(() => {
    mockState.existingUser = null;
    mockState.existingBusiness = null;
  });

  it("rejects unverified Google email addresses", async () => {
    await expect(
      linkOrCreateGoogleUser({
        sub: "google-123",
        email: "unverified@example.com",
        email_verified: false,
      })
    ).rejects.toMatchObject({
      status: 403,
      code: "UNVERIFIED_EMAIL",
    });
  });

  it("links an existing user by email and preserves their role", async () => {
    mockState.existingUser = {
      id: "user-admin-1",
      email: "admin@hvacconnect.dev",
      name: "Existing Admin",
      image: null,
      role: "admin",
      googleId: null,
    };
    mockState.existingBusiness = {
      id: "biz-admin-1",
      onboardingCompleted: true,
    };

    const result = await linkOrCreateGoogleUser({
      sub: "google-admin-sub",
      email: "ADMIN@hvacconnect.dev",
      email_verified: true,
      name: "Google Name",
      picture: "https://example.com/avatar.png",
    });

    expect(result.id).toBe("user-admin-1");
    expect(result.role).toBe("admin");
    expect(result.onboardingCompleted).toBe(true);
    expect(result.image).toBe("https://example.com/avatar.png");
  });

  it("creates a new owner and pending business with onboardingCompleted=false", async () => {
    const result = await linkOrCreateGoogleUser({
      sub: "google-new-sub",
      email: "newowner@example.com",
      email_verified: true,
      name: "Taylor Reed",
    });

    expect(result.id).toBe("new-user-1");
    expect(result.role).toBe("owner");
    expect(result.onboardingCompleted).toBe(false);
    expect(result.businessId).toBe("new-biz-1");
  });
});
