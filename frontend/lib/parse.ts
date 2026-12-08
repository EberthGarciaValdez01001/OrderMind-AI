"use client";

export type ParseKind = "pdf" | "text" | "image" | "audio" | "other";

export interface ParseResult {
  text: string;
  kind: ParseKind;
  engine: string;
  preview: boolean;
}

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export function apiBase(): string {
  return API_BASE;
}

async function pdfToText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const data = new Uint8Array(await file.arrayBuffer());
  const document = await pdfjs.getDocument({ data }).promise;
  const pages: string[] = [];
  for (let index = 1; index <= document.numPages; index += 1) {
    const page = await document.getPage(index);
    const content = await page.getTextContent();
    const line = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    pages.push(line);
  }
  return pages.join("\n").replace(/[ \t]+/g, " ").trim();
}

/**
 * Reads the real content of a file.
 * PDF and plain text are parsed in the browser. Images and audio need the
 * FastAPI engine (OCR / speech) via NEXT_PUBLIC_API_URL; without it the caller
 * receives `preview: true` and must label the result as a simulation.
 */
export async function parseFile(file: File): Promise<ParseResult> {
  const name = file.name.toLowerCase();
  const type = file.type;

  if (name.endsWith(".pdf") || type === "application/pdf") {
    try {
      const text = await pdfToText(file);
      if (text.length > 10) {
        return { text, kind: "pdf", engine: "pdf.js · parsed locally", preview: false };
      }
      return { text, kind: "pdf", engine: "pdf.js · no selectable text", preview: false };
    } catch {
      return { text: "", kind: "pdf", engine: "pdf.js · could not read", preview: true };
    }
  }

  if (name.endsWith(".txt") || name.endsWith(".md") || type.startsWith("text/")) {
    return {
      text: (await file.text()).trim(),
      kind: "text",
      engine: "text · parsed locally",
      preview: false,
    };
  }

  const kind: ParseKind = type.startsWith("image/")
    ? "image"
    : type.startsWith("audio/")
      ? "audio"
      : name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg")
        ? "image"
        : name.endsWith(".mp3") || name.endsWith(".wav") || name.endsWith(".m4a")
          ? "audio"
          : "other";

  if (API_BASE) {
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch(`${API_BASE}/api/extract`, { method: "POST", body });
      if (!response.ok) throw new Error(await response.text());
      const data = (await response.json()) as { text?: string; model?: string };
      if (data.text) {
        return {
          text: data.text,
          kind,
          engine: `${data.model ?? "SIE"} · live`,
          preview: false,
        };
      }
    } catch {
      // fall through to preview
    }
  }

  return {
    text: "",
    kind,
    engine: API_BASE ? "engine unavailable" : "engine offline · simulated preview",
    preview: true,
  };
}

export const PREVIEW_TEXT: Record<Exclude<ParseKind, "text" | "other">, string> = {
  pdf: "ORDEN DE COMPRA OC-4482\nCliente: Abarrotería San José\n1. Frijol negro 5 lb — 18 bolsas\n2. Sal yodada 1 kg — 12 unidades",
  image: "arroz 5 lb x8\nazucar 5 lb x6\nsalsa tomate x4",
  audio:
    "Hola, mándame 24 aguas de litro y medio y 12 refrescos de dos litros para la tienda.",
};
