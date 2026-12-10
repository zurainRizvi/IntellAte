import type { EditorAction } from "../actions";
import type { Recipe } from "../recipe";

/** What either assistant (on-device rules or the owner's LLM) returns for one message. */
export type AssistantReply = {
  reply: string;
  actions: EditorAction[];
  suggestions: string[];
  /** A whole new draft (the rule assistant does this for a first description). */
  replace?: Recipe;
  /** Direction slugs to offer as tiles. */
  directions?: string[];
  source?: "rules" | "llm";
};

export type ChatMessage = { role: "user" | "assistant"; content: string };
