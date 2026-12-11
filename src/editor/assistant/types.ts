import type { EditorAction } from "../actions";
import type { Recipe } from "../recipe";
import type { Brief } from "./brief";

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
  /** Studio-made work (a 3D walkthrough): the brief, filled in from the chat, ready to open. */
  brief?: Brief;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };
