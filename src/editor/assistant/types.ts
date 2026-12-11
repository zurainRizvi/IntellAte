import type { EditorAction } from "../actions";
import type { Recipe } from "../recipe";

/** What either assistant (on-device) returns for one message. */
export type AssistantReply = {
  reply: string;
  actions: EditorAction[];
  suggestions: string[];
  /** A whole new draft (the rule assistant does this for a first description). */
  replace?: Recipe;
  /** Direction slugs to offer as tiles. */
  directions?: string[];
  /** It didn't understand: watch what the visitor does next and learn from it. */
  missed?: boolean;
  /** Answered from something this visitor taught it (that phrase). */
  learnedFrom?: string;
  /** Step back or forward in the editor's history. */
  undo?: "undo" | "redo";
};

export type ChatMessage = { role: "user" | "assistant"; content: string };
