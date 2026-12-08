"use client";

import { PageHeader } from "@/components/page-header";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Progress,
  Toggle,
} from "@/components/ui";
import { useStore } from "@/lib/store";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Database,
  Globe2,
  KeyRound,
  Lock,
  MessageSquare,
  RefreshCcw,
  Save,
  Server,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

export default function SettingsPage() {
  const { pushToast, resetDemo } = useStore();
  const [profile, setProfile] = useState({
    workspace: "OrderMind Demo",
    company: "Distribuidora Central S.A.",
    email: "admin@ordermind.ai",
    timezone: "America/Guatemala (GMT-6)",
    currency: "GTQ · Quetzal",
  });
  const [thresholds, setThresholds] = useState({
    autoAccept: 82,
    ambiguity: 6,
    lowConfidence: 55,
  });
  const [policies, setPolicies] = useState({
    humanApproval: true,
    guardOutbound: true,
    blockPriceOverride: true,
    autoRegister: false,
  });
  const [channels, setChannels] = useState({
    whatsapp: true,
    voice: true,
    email: false,
    pdf: true,
  });
  const [languages, setLanguages] = useState({ es: true, en: true });

  const saved = () =>
    pushToast({
      tone: "success",
      title: "Settings saved",
      description: "New thresholds apply to the next order processed.",
    });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Settings"
        subtitle="Workspace, AI thresholds and the integrations behind the pipeline."
        actions={
          <Button variant="primary" onClick={saved}>
            <Save size={15} />
            Save changes
          </Button>
        }
      />

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card>
            <CardHeader
              title="Workspace"
              subtitle="How OrderMind identifies itself to customers"
              icon={<Globe2 size={15} />}
            />
            <CardBody className="grid gap-3 sm:grid-cols-2">
              <Field label="Workspace name">
                <input
                  className="field"
                  value={profile.workspace}
                  onChange={(event) => setProfile({ ...profile, workspace: event.target.value })}
                />
              </Field>
              <Field label="Company">
                <input
                  className="field"
                  value={profile.company}
                  onChange={(event) => setProfile({ ...profile, company: event.target.value })}
                />
              </Field>
              <Field label="Admin email">
                <input
                  className="field"
                  value={profile.email}
                  onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                />
              </Field>
              <Field label="Timezone">
                <input
                  className="field"
                  value={profile.timezone}
                  onChange={(event) => setProfile({ ...profile, timezone: event.target.value })}
                />
              </Field>
              <Field label="Currency">
                <input
                  className="field"
                  value={profile.currency}
                  onChange={(event) => setProfile({ ...profile, currency: event.target.value })}
                />
              </Field>
              <Field label="Order ID prefix" hint="read-only in demo">
                <input className="field bg-[#f8fafc] text-muted" value="ORD-" readOnly />
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="AI decision thresholds"
              subtitle="How much confidence the agent needs before it acts"
              icon={<Zap size={15} />}
              action={<Badge tone="blue">Tuned for demo</Badge>}
            />
            <CardBody className="space-y-5">
              <Slider
                label="Auto-accept confidence"
                hint="Above this, a match is selected without asking. Human approval is still required to commit money."
                value={thresholds.autoAccept}
                min={60}
                max={95}
                suffix="%"
                onChange={(value) => setThresholds({ ...thresholds, autoAccept: value })}
              />
              <Slider
                label="Ambiguity gap"
                hint="If the top two candidates are closer than this, the agent asks instead of guessing."
                value={thresholds.ambiguity}
                min={1}
                max={20}
                suffix=" pts"
                onChange={(value) => setThresholds({ ...thresholds, ambiguity: value })}
              />
              <Slider
                label="Low-confidence floor"
                hint="Below this, the product is treated as not found."
                value={thresholds.lowConfidence}
                min={30}
                max={80}
                suffix="%"
                onChange={(value) => setThresholds({ ...thresholds, lowConfidence: value })}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Human approval policy"
              subtitle="The guardrails judges care about"
              icon={<ShieldCheck size={15} />}
            />
            <CardBody className="divide-y divide-[#f0f2f7] py-0">
              <Toggle
                label="Require human approval for every order"
                description="No order that commits stock or money is confirmed without a person."
                checked={policies.humanApproval}
                onChange={(next) => setPolicies({ ...policies, humanApproval: next })}
              />
              <Toggle
                label="Guard every outbound message"
                description="Qwen3Guard reviews replies for PII, injection and unauthorised commitments."
                checked={policies.guardOutbound}
                onChange={(next) => setPolicies({ ...policies, guardOutbound: next })}
              />
              <Toggle
                label="Block price overrides by the model"
                description="Prices always come from the catalogue, never from the language model."
                checked={policies.blockPriceOverride}
                onChange={(next) => setPolicies({ ...policies, blockPriceOverride: next })}
              />
              <Toggle
                label="Auto-register approved orders"
                description="Commit stock and credit as soon as a manager approves."
                checked={policies.autoRegister}
                onChange={(next) => setPolicies({ ...policies, autoRegister: next })}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Channels & languages"
              subtitle="What the intake pipeline accepts"
              icon={<MessageSquare size={15} />}
            />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                {[
                  ["whatsapp", "WhatsApp Business"],
                  ["voice", "Voice notes"],
                  ["email", "Email inbox"],
                  ["pdf", "PDF purchase orders"],
                ].map(([key, label]) => (
                  <Toggle
                    key={key}
                    label={label}
                    checked={channels[key as keyof typeof channels]}
                    onChange={(next) =>
                      setChannels({ ...channels, [key]: next })
                    }
                  />
                ))}
              </div>
              <div className="space-y-2">
                <div className="text-[12px] font-medium text-[#42526b]">Reply languages</div>
                {[
                  ["es", "Español", "Primary market"],
                  ["en", "English", "Bilingual customers"],
                ].map(([key, label, hint]) => (
                  <button
                    key={key}
                    onClick={() =>
                      setLanguages({
                        ...languages,
                        [key]: !languages[key as keyof typeof languages],
                      })
                    }
                    className={
                      languages[key as keyof typeof languages]
                        ? "flex w-full items-center gap-2 rounded-lg border border-[#dbeafe] bg-primary-soft px-3 py-2 text-left"
                        : "flex w-full items-center gap-2 rounded-lg border border-line px-3 py-2 text-left"
                    }
                  >
                    <CheckCircle2
                      size={15}
                      className={
                        languages[key as keyof typeof languages]
                          ? "text-primary"
                          : "text-[#cbd5e1]"
                      }
                    />
                    <span className="text-[12px] font-medium text-ink">{label}</span>
                    <span className="ml-auto text-[10.5px] text-muted">{hint}</span>
                  </button>
                ))}
                <div className="rounded-lg border border-line bg-[#fbfcfe] p-2.5 text-[10.5px] leading-4 text-muted">
                  The guard model supports both configured languages. Add a language only
                  after verifying the transcription and guard models.
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Integrations"
              subtitle="The stack behind the demo"
              icon={<Server size={15} />}
            />
            <CardBody className="space-y-2.5">
              <Integration
                icon={<Sparkles size={14} />}
                name="Superlinked SIE"
                detail="6 models · Serverless"
                status="connected"
              />
              <Integration
                icon={<Server size={14} />}
                name="FastAPI backend"
                detail="localhost:8000"
                status="connected"
              />
              <Integration
                icon={<Database size={14} />}
                name="PostgreSQL"
                detail="orders · inventory · audit"
                status="configured"
              />
              <Integration
                icon={<MessageSquare size={14} />}
                name="WhatsApp Business"
                detail="sandbox number"
                status="pending"
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="API key" subtitle="Used by the intake pipeline" icon={<KeyRound size={15} />} />
            <CardBody className="space-y-2">
              <div className="flex items-center gap-2 rounded-lg border border-line bg-[#fbfcfe] px-3 py-2">
                <span className="font-mono text-[11px] text-[#42526b]">
                  sk-sie-••••••••••••••••
                </span>
                <button
                  onClick={() =>
                    pushToast({
                      tone: "info",
                      title: "Key copied",
                      description: "Treat it like a password.",
                    })
                  }
                  className="ml-auto text-[#94a3b8] hover:text-ink"
                  aria-label="Copy API key"
                >
                  <Copy size={13} />
                </button>
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] text-muted">
                <Lock size={11} /> Stored as an environment variable, never in the repo.
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Plan" subtitle="Hackathon workspace" icon={<CreditCard size={15} />} />
            <CardBody className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-muted">Orders this month</span>
                <span className="tabular text-[12px] font-medium">1,284 / 5,000</span>
              </div>
              <Progress value={25.7} color="#3b82f6" />
              <div className="flex items-center justify-between text-[10.5px] text-muted">
                <span>25.7% of the demo quota</span>
                <span>Resets Dec 31</span>
              </div>
              <Button variant="soft" className="mt-2 w-full" onClick={saved}>
                Manage plan
              </Button>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Demo controls"
              subtitle="State saved in this browser"
              icon={<RefreshCcw size={15} />}
            />
            <CardBody className="space-y-2">
              <p className="text-[11.5px] leading-5 text-muted">
                Approvals, stock changes and new products persist across reloads.
                Reset before a live demo to return to the seeded workspace.
              </p>
              <Button variant="secondary" className="w-full" onClick={resetDemo}>
                <RefreshCcw size={14} />
                Reset demo data
              </Button>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Slider({
  label,
  hint,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[12.5px] font-medium text-ink">{label}</span>
        <span className="tabular rounded-md border border-line bg-[#f8fafc] px-2 py-0.5 text-[11.5px] font-medium text-ink">
          {value}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#e7eaf2] accent-[#3b82f6]"
      />
      <div className="mt-1 text-[10.5px] leading-4 text-muted">{hint}</div>
    </div>
  );
}

function Integration({
  icon,
  name,
  detail,
  status,
}: {
  icon: ReactNode;
  name: string;
  detail: string;
  status: "connected" | "configured" | "pending";
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-line p-2.5">
      <div className="grid h-7 w-7 place-items-center rounded-md bg-[#f8fafc] text-[#64748b]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[11.5px] font-medium text-ink">{name}</div>
        <div className="truncate text-[10px] text-muted">{detail}</div>
      </div>
      <Badge
        tone={status === "connected" ? "green" : status === "configured" ? "blue" : "slate"}
      >
        {status}
      </Badge>
    </div>
  );
}
