"use client";

import { PageHeader } from "@/components/page-header";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Progress,
  Sparkline,
} from "@/components/ui";
import { timeOnly, shortDate } from "@/lib/format";
import { useStore } from "@/lib/store";
import type { Agent } from "@/lib/types";
import {
  Activity,
  ArrowRight,
  Boxes,
  CheckCircle2,
  Clock3,
  Cpu,
  Database,
  Pause,
  Play,
  ScanText,
  Scale,
  Server,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";

const ICONS = {
  scan: ScanText,
  boxes: Boxes,
  scale: Scale,
  shield: ShieldCheck,
} as const;

const COLORS = {
  blue: "#3b82f6",
  violet: "#8b5cf6",
  emerald: "#10b981",
  amber: "#f59e0b",
} as const;

const MODELS = [
  { name: "Qwen3.8 27B", role: "Structured extraction", icon: Cpu },
  { name: "Qwen3 Embedding 4B", role: "Catalogue retrieval", icon: Database },
  { name: "Qwen3 Reranker 4B", role: "Candidate ranking", icon: Activity },
  { name: "Whisper large v3 turbo", role: "Speech to text", icon: Server },
  { name: "LightOnOCR-3", role: "Handwriting OCR", icon: ScanText },
  { name: "Qwen3Guard 4B", role: "Outbound safety", icon: ShieldCheck },
];

export default function AgentsPage() {
  const { agents, logs, toggleAgent, pushToast } = useStore();

  return (
    <div className="space-y-4">
      <PageHeader
        title="AI Agents"
        subtitle="Four specialists with clear jobs. One pipeline, fully observable."
        badge={
          <Badge tone="green">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-success" />
            4 operational
          </Badge>
        }
        actions={
          <Button
            onClick={() =>
              pushToast({
                tone: "success",
                title: "Health check passed",
                description: "All four agents answered in under 900 ms.",
              })
            }
          >
            <Activity size={15} />
            Run health check
          </Button>
        }
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {agents.map((agent) => (
          <AgentCard
            key={agent.id}
            agent={agent}
            onToggle={() => toggleAgent(agent.id)}
            onRun={() =>
              pushToast({
                tone: "info",
                title: `${agent.name} run queued`,
                description: "The agent will pick up the next item in the queue.",
              })
            }
          />
        ))}
      </div>

      <Card>
        <CardHeader
          title="Agent pipeline"
          subtitle="Every order passes through all four specialists in order"
          icon={<Sparkles size={15} />}
          action={
            <span className="text-[11.5px] text-muted">avg 3.1 s end to end</span>
          }
        />
        <CardBody>
          <div className="flex flex-col items-stretch gap-2 lg:flex-row lg:items-center">
            {agents.map((agent, index) => {
              const Icon = ICONS[agent.icon];
              const color = COLORS[agent.accent];
              return (
                <div key={agent.id} className="flex flex-1 items-center gap-2">
                  <div className="flex flex-1 items-center gap-3 rounded-xl border border-line bg-[#fbfcfe] p-3">
                    <div
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg"
                      style={{ background: `${color}12`, color }}
                    >
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-semibold text-ink">
                        {agent.name}
                      </div>
                      <div className="truncate text-[10.5px] text-muted">{agent.role}</div>
                    </div>
                    <span
                      className={
                        agent.status === "active"
                          ? "ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                          : "ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[#cbd5e1]"
                      }
                    />
                  </div>
                  {index < agents.length - 1 && (
                    <ArrowRight size={15} className="hidden shrink-0 text-[#c3ccdb] lg:block" />
                  )}
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Live activity"
            subtitle="The most recent work from every agent"
            icon={<Activity size={15} />}
            action={<Badge tone="blue">Streaming</Badge>}
          />
          <div className="divide-y divide-[#f0f2f7]">
            {logs.slice(0, 9).map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-4 py-2.5">
                <span
                  className={
                    log.result === "success"
                      ? "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                      : log.result === "warning"
                        ? "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
                        : "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                  }
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-medium text-ink">{log.title}</span>
                    <Badge tone="slate">{log.type}</Badge>
                    {log.orderId && (
                      <span className="tabular text-[10.5px] text-muted">{log.orderId}</span>
                    )}
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-[11px] text-muted">{log.detail}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[10.5px] text-muted">{log.actor}</div>
                  <div className="text-[10px] text-[#a3aec0]">
                    {shortDate(log.at)} · {timeOnly(log.at)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="System health"
              subtitle="SIE Serverless · us-east"
              icon={<Zap size={15} />}
              action={
                <Badge tone="green">
                  <CheckCircle2 size={11} /> Healthy
                </Badge>
              }
            />
            <CardBody className="space-y-2.5">
              {MODELS.map((model) => {
                const Icon = model.icon;
                return (
                  <div key={model.name} className="flex items-center gap-2.5">
                    <div className="grid h-7 w-7 place-items-center rounded-md bg-[#f8fafc] text-[#64748b]">
                      <Icon size={13} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[11.5px] font-medium text-ink">
                        {model.name}
                      </div>
                      <div className="text-[10px] text-muted">{model.role}</div>
                    </div>
                    <span className="text-[10px] font-medium text-success">ready</span>
                  </div>
                );
              })}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Performance" subtitle="Last 24 hours" icon={<Clock3 size={15} />} />
            <CardBody className="space-y-3">
              <Metric label="End-to-end latency" value="3.1 s" pct={72} color="#3b82f6" />
              <Metric label="Guard pass rate" value="99.7%" pct={99.7} color="#10b981" />
              <Metric label="Human override rate" value="2.4%" pct={2.4} color="#f59e0b" />
              <Metric label="Queue utilisation" value="68%" pct={68} color="#8b5cf6" />
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function AgentCard({
  agent,
  onToggle,
  onRun,
}: {
  agent: Agent;
  onToggle: () => void;
  onRun: () => void;
}) {
  const Icon = ICONS[agent.icon];
  const color = COLORS[agent.accent];
  return (
    <div className="card rise flex flex-col p-4">
      <div className="flex items-start gap-3">
        <div
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
          style={{ background: `${color}12`, color }}
        >
          <Icon size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-[13px] font-semibold text-ink">{agent.name}</span>
            <span
              className={
                agent.status === "active"
                  ? "h-1.5 w-1.5 shrink-0 rounded-full bg-success"
                  : "h-1.5 w-1.5 shrink-0 rounded-full bg-[#cbd5e1]"
              }
            />
          </div>
          <div className="text-[10.5px] text-muted">{agent.role}</div>
        </div>
        <Badge tone={agent.status === "active" ? "green" : "slate"}>{agent.status}</Badge>
      </div>

      <p className="mt-2.5 line-clamp-3 text-[11.5px] leading-4 text-muted">
        {agent.description}
      </p>

      <div className="mt-3 flex items-end justify-between">
        <div className="flex gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-[0.06em] text-[#94a3b8]">Tasks</div>
            <div className="tabular text-[14px] font-semibold text-ink">
              {agent.tasks.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.06em] text-[#94a3b8]">Accuracy</div>
            <div className="tabular text-[14px] font-semibold text-ink">{agent.accuracy}%</div>
          </div>
        </div>
        <Sparkline data={agent.activity} color={color} height={28} />
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
        <span className="text-[10.5px] text-muted">{agent.lastRun} · {agent.latency}</span>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onRun} aria-label="Run now">
            <Play size={12} />
          </Button>
          <Button variant="secondary" size="sm" onClick={onToggle}>
            {agent.status === "active" ? <Pause size={12} /> : <Play size={12} />}
            {agent.status === "active" ? "Pause" : "Resume"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  pct,
  color,
}: {
  label: string;
  value: string;
  pct: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11.5px]">
        <span className="text-muted">{label}</span>
        <span className="tabular font-medium text-ink">{value}</span>
      </div>
      <Progress value={pct} color={color} />
    </div>
  );
}
