// SPDX-License-Identifier: MIT
// Central BYOK (Bring Your Own Key) gate. When ALLOW_BUILTIN_AI is not "1",
// server functions must refuse to spend the workspace LOVABLE_API_KEY on
// end-user AI (STT / translate / summary / chat). Users bring their own
// OpenAI-compatible key via the in-player ✨ AI settings dialog.

const BYOK_MESSAGE =
  "This deployment requires you to bring your own AI key. Open the ✨ AI settings inside the player (or your dashboard) and add a free OpenRouter / OpenAI-compatible key to continue.";

export function assertBuiltinAiAllowed(): string {
  const key = process.env.LOVABLE_API_KEY;
  const allow = process.env.ALLOW_BUILTIN_AI === "1";
  if (!allow || !key) {
    const err = new Error(BYOK_MESSAGE);
    (err as { status?: number }).status = 402;
    throw err;
  }
  return key;
}

export { BYOK_MESSAGE };
