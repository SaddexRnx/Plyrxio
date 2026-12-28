// SPDX-License-Identifier: MIT
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { assertPublicAiRateLimit } from "./aiBudget.server";
import { translateBatch } from "./translate.server";

const GlossaryEntry = z.object({
  source: z.string().min(1).max(120),
  target: z.string().min(1).max(200),
});

const Input = z.object({
  lines: z.array(z.string().min(1)).min(1).max(200),
  targetLang: z.string().min(2).max(10),
  targetLabel: z.string().min(2).max(60),
  sourceLang: z.string().min(2).max(10).optional(),
  glossary: z.array(GlossaryEntry).max(100).optional(),
});

export const translateLines = createServerFn({ method: "POST" })
  .validator((data: unknown) => Input.parse(data))
  .handler(async ({ data }) => {
    await assertPublicAiRateLimit("translate", { limit: 30, windowMs: 60_000 });
    return translateBatch(data);
  });
