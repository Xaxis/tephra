"use client";
import { createContext, type ReactNode, useContext } from "react";
import { type Paragraph, plainText } from "../lib/prose";
import { Inline } from "./Prose";

/** Short data strings that carry citations or fact templates, resolved on the server, by their text. */
export type TextMap = Record<string, Paragraph>;

const Texts = createContext<TextMap>({});

export function TextProvider({ value, children }: { value: TextMap; children: ReactNode }) {
  return <Texts.Provider value={value}>{children}</Texts.Provider>;
}

/** A data string as the reader should see it: citations as chips, facts filled in. */
export function Text({ s }: { s: string | undefined }) {
  const map = useContext(Texts);
  if (!s) return null;
  const p = map[s];
  return p ? <Inline p={p} /> : s;
}

/** The same string as plain text, for a title attribute. */
export function usePlain(): (s: string | undefined) => string {
  const map = useContext(Texts);
  return (s) => {
    if (!s) return "";
    const p = map[s];
    return p ? plainText(p) : s;
  };
}
