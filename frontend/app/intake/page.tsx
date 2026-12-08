"use client";

import { PageHeader } from "@/components/page-header";
import { OrderTable } from "@/components/order-table";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Confidence,
  EmptyState,
  Field,
  Progress,
} from "@/components/ui";
import { money } from "@/lib/format";
import { PREVIEW_TEXT, parseFile } from "@/lib/parse";
import { useStore } from "@/lib/store";
import type { Channel } from "@/lib/types";
import { CHANNEL_META } from "@/lib/ui";
import {
  AudioLines,
  Boxes,
  CheckCircle2,
  ChevronRight,
  FileText,
  ImageIcon,
  Loader2,
  MessageSquare,
  Mic,
  ScanText,
  Send,
  Sparkles,
  UploadCloud,
  Warehouse,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";

const STAGES = [
  { key: "upload", label: "Uploading", detail: "File received and normalised", icon: UploadCloud },
  { key: "transcribe", label: "Transcribing", detail: "Speech or OCR to text", icon: AudioLines },
  { key: "extract", label: "Extracting", detail: "Typed fields from messy input", icon: ScanText },
  { key: "match", label: "Matching products", detail: "Catalogue retrieval + rerank", icon: Boxes },
  { key: "inventory", label: "Checking inventory", detail: "Stock, credit and account rules", icon: Warehouse },
  { key: "ready", label: "Ready for review", detail: "Order queued for human approval", icon: CheckCircle2 },
];

const SAMPLES = [
  "Buenas tardes, necesito 24 bolsas de arroz de 5 lb, 12 aceites de 1 litro y 10 azúcares.",
  "Mándame 18 refrescos de dos litros y 12 galletas de soda para el viernes.",
  "Good morning, please send 30 whole milk 1 L and 10 queso fresco 500 g.",
];

function delay(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export default function IntakePage() {
  const { customers, createIntakeOrder, pushToast, getOrder, orders } = useStore();
  const [tab, setTab] = useState<"message" | "upload">("message");
  const [text, setText] = useState(SAMPLES[0]);
  const [customerId, setCustomerId] = useState("C-001");
  const [language, setLanguage] = useState<"es" | "en">("es");
  const [fileName, setFileName] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parseInfo, setParseInfo] = useState<{ engine: string; preview: boolean } | null>(
    null,
  );
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState(-1);
  const [running, setRunning] = useState(false);
  const [resultId, setResultId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const customer = customers.find((c) => c.id === customerId);
  const order = resultId ? getOrder(resultId) : undefined;

  async function run(channel: Channel) {
    if (running) return;
    setRunning(true);
    setResultId(null);
    setStage(0);
    for (let i = 0; i < STAGES.length - 1; i += 1) {
      setStage(i);
      await delay(620 + (i === 2 ? 380 : 0));
    }
    const created = createIntakeOrder({
      text: text || fileName || "Pedido sin texto",
      channel,
      customerId,
      language,
    });
    setStage(STAGES.length);
    setRunning(false);
    setResultId(created.id);
    pushToast({
      tone: "success",
      title: `${created.id} ready for review`,
      description: `${created.items.length} products matched · ${money(created.total)}`,
    });
  }

  function handleFiles(files: FileList | null) {
    const next = files?.[0];
    if (!next) return;
    void readFile(next);
  }

  async function readFile(next: File) {
    setFile(next);
    setFileName(next.name);
    setTab("upload");
    setParsing(true);
    setParseInfo(null);
    try {
      const parsed = await parseFile(next);
      if (parsed.text) {
        setText(parsed.text);
        setParseInfo({ engine: parsed.engine, preview: parsed.preview });
      } else {
        const fallback =
          parsed.kind === "audio" || parsed.kind === "image"
            ? PREVIEW_TEXT[parsed.kind]
            : "";
        if (fallback) setText(fallback);
        setParseInfo({ engine: parsed.engine, preview: true });
      }
    } finally {
      setParsing(false);
    }
  }

  function onDrop(event: React.DragEvent) {
    event.preventDefault();
    setDragging(false);
    handleFiles(event.dataTransfer.files);
  }

  const progress = running
    ? ((stage + 1) / STAGES.length) * 100
    : resultId
      ? 100
      : 0;

  const currentChannel: Channel =
    tab === "upload" && fileName
      ? fileName.endsWith(".pdf")
        ? "pdf"
        : /\.(png|jpe?g|webp|heic)$/i.test(fileName)
          ? "image"
          : /\.(mp3|wav|m4a|ogg)$/i.test(fileName)
            ? "audio"
            : "text"
      : "text";

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Order Intake"
        subtitle="Drop anything a customer sends. The agents turn it into a verified order."
        badge={
          <Badge tone="blue">
            <Sparkles size={11} />
            4 agents
          </Badge>
        }
        actions={
          <Link href="/orders">
            <Button variant="secondary">View all orders</Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(["text", "image", "pdf", "audio"] as Channel[]).map((channel) => {
          const meta = CHANNEL_META[channel];
          const Icon =
            channel === "text"
              ? MessageSquare
              : channel === "image"
                ? ImageIcon
                : channel === "pdf"
                  ? FileText
                  : Mic;
          return (
            <div key={channel} className="card flex items-center gap-3 p-3.5">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary-soft text-primary">
                <Icon size={16} />
              </div>
              <div>
                <div className="text-[12.5px] font-medium text-ink">{meta.label}</div>
                <div className="text-[11px] text-muted">
                  {channel === "text"
                    ? "Paste or type"
                    : channel === "audio"
                      ? "Whisper transcription"
                      : channel === "image"
                        ? "LightOnOCR-3"
                        : "Docling parser"}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-3">
          <CardHeader
            title="New intake"
            subtitle="Every message is processed by the same pipeline"
            icon={<MessageSquare size={15} />}
            action={
              <div className="flex items-center gap-1 rounded-lg border border-line bg-[#f8fafc] p-1">
                <button
                  onClick={() => setTab("message")}
                  className={
                    tab === "message"
                      ? "h-7 rounded-md bg-white px-2.5 text-[11.5px] font-medium text-ink shadow-sm"
                      : "h-7 rounded-md px-2.5 text-[11.5px] font-medium text-muted"
                  }
                >
                  Message
                </button>
                <button
                  onClick={() => setTab("upload")}
                  className={
                    tab === "upload"
                      ? "h-7 rounded-md bg-white px-2.5 text-[11.5px] font-medium text-ink shadow-sm"
                      : "h-7 rounded-md px-2.5 text-[11.5px] font-medium text-muted"
                  }
                >
                  Upload file
                </button>
              </div>
            }
          />

          <CardBody className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Customer">
                <select
                  value={customerId}
                  onChange={(event) => {
                    setCustomerId(event.target.value);
                    const next = customers.find((c) => c.id === event.target.value);
                    if (next) setLanguage(next.language);
                  }}
                  className="field"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {c.city}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Reply language">
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value as "es" | "en")}
                  className="field"
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                </select>
              </Field>
            </div>

            {tab === "message" ? (
              <div>
                <div className="mb-3 space-y-2.5 rounded-xl border border-line bg-[#fbfcfe] p-3">
                  <div className="flex items-start gap-2.5">
                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#e0e7ff] text-[10px] font-semibold text-[#4338ca]">
                      {customer?.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="mb-1 flex items-center gap-2">
                        <span className="text-[11.5px] font-medium text-ink">
                          {customer?.name}
                        </span>
                        <span className="text-[10px] text-muted">09:41</span>
                        <Badge tone="green">WhatsApp</Badge>
                      </div>
                      <div className="rounded-lg rounded-tl-sm border border-line bg-white px-3 py-2 text-[12.5px] leading-5 text-[#334155]">
                        Buenas tardes, ¿me mandas 24 bolsas de arroz de 5 lb, 12 aceites
                        de 1 litro y 10 azúcares para el viernes?
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start justify-end gap-2.5">
                    <div className="max-w-[80%] rounded-lg rounded-tr-sm bg-primary px-3 py-2 text-[12px] leading-5 text-white">
                      ¡Recibido! Estamos procesando tu pedido.
                    </div>
                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#dbeafe] text-[10px] font-semibold text-[#1d4ed8]">
                      AI
                    </div>
                  </div>
                </div>

                <div className="relative">
                  <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    rows={3}
                    placeholder="Type or paste an order in Spanish or English…"
                    className="field pr-12"
                  />
                  <button
                    onClick={() => run("text")}
                    disabled={running || text.trim().length === 0}
                    aria-label="Process order"
                    className="absolute bottom-2.5 right-2.5 grid h-8 w-8 place-items-center rounded-lg bg-primary text-white transition-colors hover:bg-[#326fd8] disabled:opacity-40"
                  >
                    {running ? (
                      <Loader2 size={15} className="spin-slow" />
                    ) : (
                      <Send size={15} />
                    )}
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] text-muted">Try:</span>
                  {SAMPLES.map((sample, index) => (
                    <button
                      key={index}
                      onClick={() => setText(sample)}
                      className="rounded-full border border-line bg-white px-2 py-0.5 text-[10.5px] text-[#42526b] hover:border-[#c7d2fe] hover:text-primary"
                    >
                      Sample {index + 1}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  onClick={() => inputRef.current?.click()}
                  className={
                    dragging
                      ? "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary bg-primary-soft px-6 py-10 text-center transition-colors"
                      : "flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#d7ddea] bg-[#fbfcfe] px-6 py-10 text-center transition-colors hover:border-[#b9c6dd] hover:bg-[#f8fafc]"
                  }
                >
                  <div className="grid h-11 w-11 place-items-center rounded-xl border border-line bg-white text-primary shadow-sm">
                    <UploadCloud size={20} />
                  </div>
                  <div className="mt-3 text-[13px] font-medium text-ink">
                    Drag & drop a voice note, photo or PDF
                  </div>
                  <div className="mt-1 text-[11.5px] text-muted">
                    or click to browse · MP3, WAV, JPG, PNG, PDF up to 25 MB
                  </div>
                  <input
                    ref={inputRef}
                    type="file"
                    accept=".pdf,.txt,.md,image/*,audio/*"
                    className="hidden"
                    onChange={(event) => {
                      handleFiles(event.target.files);
                      event.target.value = "";
                    }}
                  />
                </div>

                {fileName && (
                  <div className="mt-3 rounded-lg border border-line bg-white p-3">
                    <div className="flex items-center gap-3">
                      <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary-soft text-primary">
                        {currentChannel === "pdf" ? (
                          <FileText size={16} />
                        ) : currentChannel === "image" ? (
                          <ImageIcon size={16} />
                        ) : currentChannel === "audio" ? (
                          <Mic size={16} />
                        ) : (
                          <FileText size={16} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[12.5px] font-medium text-ink">
                          {fileName}
                        </div>
                        <div className="text-[11px] text-muted">
                          {parsing
                            ? "Reading file…"
                            : parseInfo
                              ? parseInfo.engine
                              : CHANNEL_META[currentChannel].label}
                        </div>
                      </div>
                      {!parsing && parseInfo && (
                        <Badge tone={parseInfo.preview ? "amber" : "green"}>
                          {parseInfo.preview ? "Preview" : "Parsed"}
                        </Badge>
                      )}
                      <button
                        onClick={() => {
                          setFileName(null);
                          setFile(null);
                          setParseInfo(null);
                        }}
                        aria-label="Remove file"
                        className="text-[#94a3b8] hover:text-ink"
                      >
                        <X size={15} />
                      </button>
                    </div>
                    {parseInfo?.preview && (
                      <div className="mt-2 rounded-md border border-[#fde68a] bg-[#fffbeb] px-2.5 py-2 text-[10.5px] leading-4 text-[#92400e]">
                        Simulated preview: OCR and speech need the FastAPI engine. Set{" "}
                        <code className="font-mono">NEXT_PUBLIC_API_URL</code> to run SIE
                        live, or paste the text in the Message tab.
                      </div>
                    )}
                    {!parseInfo?.preview && parseInfo && currentChannel === "pdf" && (
                      <div className="mt-2 rounded-md border border-[#d1fae5] bg-[#ecfdf5] px-2.5 py-2 text-[10.5px] leading-4 text-[#047857]">
                        Text extracted from the PDF in the browser. Review it below
                        before processing.
                      </div>
                    )}
                  </div>
                )}

                {!parsing && text.trim().length > 0 && (
                  <div className="mt-3">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#7c8aa0]">
                        Extracted text
                      </span>
                      <span className="text-[10.5px] text-muted">editable</span>
                    </div>
                    <textarea
                      value={text}
                      onChange={(event) => setText(event.target.value)}
                      rows={4}
                      className="field text-[12px]"
                    />
                  </div>
                )}

                <Button
                  variant="primary"
                  className="mt-3 w-full"
                  disabled={
                    running || parsing || (!fileName && text.trim().length === 0)
                  }
                  onClick={() => run(currentChannel)}
                >
                  {parsing ? (
                    <>
                      <Loader2 size={15} className="spin-slow" /> Reading file…
                    </>
                  ) : running ? (
                    <>
                      <Loader2 size={15} className="spin-slow" /> Processing…
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} /> Process with agents
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardBody>
        </Card>

        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader
              title="Agent pipeline"
              subtitle="Live processing status"
              icon={<Sparkles size={15} />}
              action={
                <Badge tone={running ? "violet" : resultId ? "green" : "slate"}>
                  {running ? "Processing" : resultId ? "Complete" : "Idle"}
                </Badge>
              }
            />
            <CardBody>
              <Progress value={progress} color={resultId ? "#10b981" : "#3b82f6"} />
              <div className="mt-4 space-y-1">
                {STAGES.map((item, index) => {
                  const Icon = item.icon;
                  const done = index < stage || (!running && resultId !== null);
                  const active = running && index === stage;
                  return (
                    <div
                      key={item.key}
                      className={
                        active
                          ? "flex items-center gap-3 rounded-lg border border-[#dbeafe] bg-primary-soft px-2.5 py-2"
                          : "flex items-center gap-3 rounded-lg px-2.5 py-2"
                      }
                    >
                      <div
                        className={
                          done
                            ? "grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#ecfdf5] text-success"
                            : active
                              ? "grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-primary ring-1 ring-[#bfdbfe]"
                              : "grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f1f5f9] text-[#94a3b8]"
                        }
                      >
                        {active ? (
                          <Loader2 size={14} className="spin-slow" />
                        ) : done ? (
                          <CheckCircle2 size={14} />
                        ) : (
                          <Icon size={13} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className={
                            active
                              ? "text-[12.5px] font-medium text-primary"
                              : done
                                ? "text-[12.5px] font-medium text-ink"
                                : "text-[12.5px] text-muted"
                          }
                        >
                          {item.label}
                        </div>
                        <div className="text-[10.5px] text-muted">{item.detail}</div>
                      </div>
                      <span className="text-[10px] text-muted">
                        {done ? "done" : active ? "running" : "—"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[10.5px] text-muted">
                <span>Whisper · LightOnOCR · Qwen3.8</span>
                <span className="flex items-center gap-1">
                  <ShieldCheckIcon /> guard on outbound
                </span>
              </div>
            </CardBody>
          </Card>

          {order ? (
            <Card className="rise border-[#d1fae5]">
              <CardHeader
                title="Ready for review"
                subtitle={`${order.id} · ${customer?.name}`}
                icon={<CheckCircle2 size={15} />}
                action={<Badge tone="green">Pending approval</Badge>}
              />
              <CardBody className="space-y-3">
                <div className="space-y-2">
                  {order.items.map((item) => (
                    <div key={item.sku ?? item.name} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="truncate text-[12px] text-[#42526b]">
                          {item.qty} × {item.name}
                        </div>
                        <div className="text-[10px] text-muted">{item.sku}</div>
                      </div>
                      <Confidence value={item.confidence} />
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between border-t border-line pt-3">
                  <span className="text-[12px] text-muted">Order total</span>
                  <span className="tabular text-[16px] font-semibold text-ink">
                    {money(order.total)}
                  </span>
                </div>
                <Link href={`/orders/${order.id}`} className="block">
                  <Button variant="primary" className="w-full">
                    Review order <ChevronRight size={15} />
                  </Button>
                </Link>
              </CardBody>
            </Card>
          ) : (
            <Card>
              <EmptyState
                icon={<AudioLines size={20} />}
                title="No intake in progress"
                description="Send a message or upload a file. The pipeline will show each model working in real time."
              />
            </Card>
          )}
        </div>
      </div>

      <Card>
        <CardHeader
          title="Recent intakes"
          subtitle="Everything the agents have processed, newest first"
          icon={<MessageSquare size={15} />}
          action={
            <Link
              href="/orders"
              className="text-[12px] font-medium text-primary hover:underline"
            >
              View all
            </Link>
          }
        />
        <OrderTable
          orders={[...orders]
            .sort(
              (a, b) =>
                new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
            )
            .slice(0, 6)}
        />
      </Card>
    </div>
  );
}

function ShieldCheckIcon() {
  return <CheckCircle2 size={11} className="text-success" />;
}
