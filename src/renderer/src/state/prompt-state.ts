import { createStore, useStore } from "zustand";

// 앱 화면 안에서 묻는 질문(design.md 4.4, 5.4, AC-01-29). commands/가 ask로 묻고 ConnectedPrompts가 그린다.

import type { Prompt } from "../components/Prompts";

export type { Prompt };

export type PromptAnswer = {
  unsaved: "save" | "discard" | "cancel";
  recovery: "recover" | "discard";
  discardRecovery: "confirm" | "cancel";
  missing: "remove" | "keep";
  deleteProject: "confirm" | "cancel";
};

type PromptValues = { prompt: Prompt | null; resolve: ((answer: string) => void) | null };
type PromptState = PromptValues & { answer: (answer: string) => void };

export const promptState = createStore<PromptState>()((set, get) => ({
  prompt: null,
  resolve: null,
  answer: (answer) => {
    const { resolve } = get();
    set({ prompt: null, resolve: null });
    resolve?.(answer);
  },
}));

export function usePrompt<T>(selector: (state: PromptState) => T): T {
  return useStore(promptState, selector);
}

export function ask<P extends Prompt>(prompt: P): Promise<PromptAnswer[P["kind"]]> {
  return new Promise((resolve) => promptState.setState({ prompt, resolve: resolve as (answer: string) => void }));
}
