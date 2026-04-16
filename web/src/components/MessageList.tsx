import { useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGhost } from "@fortawesome/free-solid-svg-icons";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  streaming?: boolean;
  tool?: string;
};

type Props = {
  messages: Message[];
};

export default function MessageList({ messages }: Props) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  return (
    <div
      className="flex-1 overflow-y-auto overflow-x-hidden msg-scroll-mask"
      style={{
        // Leaves room for the fixed StatusBar (glass pill + safe-area inset).
        paddingTop: "calc(72px + env(safe-area-inset-top))",
        paddingBottom: "calc(140px + env(safe-area-inset-bottom))",
      }}
    >
      <div className="mx-auto flex max-w-2xl flex-col gap-3 px-4 sm:gap-4 sm:px-6">
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          messages.map((msg) => <Bubble key={msg.id} msg={msg} />)
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
}

function Bubble({ msg }: { msg: Message }) {
  const isUser = msg.role === "user";
  return (
    <div
      className={`flex animate-msg-rise ${isUser ? "justify-end" : "justify-start"}`}
    >
      <div
        className={[
          "min-w-0 max-w-[88%] rounded-2xl px-4 py-3 text-[15px] leading-[1.55]",
          isUser
            ? "glass-bubble-user font-mono"
            : "glass-bubble-assistant",
        ].join(" ")}
        style={{ overflowWrap: "anywhere" }}
      >
        {isUser ? (
          <span
            style={{
              display: "block",
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              wordBreak: "break-word",
            }}
          >
            {msg.content}
          </span>
        ) : (
          <div className="md-body">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {msg.content}
            </ReactMarkdown>
            {msg.streaming && !msg.tool ? (
              <span className="caret" aria-hidden />
            ) : null}
          </div>
        )}
        {msg.tool && msg.streaming ? <ToolTag name={msg.tool} /> : null}
      </div>
    </div>
  );
}

function ToolTag({ name }: { name: string }) {
  return (
    <div
      className="mt-2 inline-flex items-center gap-2 font-mono text-[11px] uppercase"
      style={{ letterSpacing: "0.16em", color: "rgba(34,255,136,0.72)" }}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full animate-pulse-dot"
        style={{
          background: "#22ff88",
          boxShadow: "0 0 8px rgba(34,255,136,0.8)",
        }}
      />
      <span>running {name}</span>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-[62vh] flex-col items-center justify-center gap-5 text-center select-none">
      <div className="relative flex items-center justify-center">
        <div
          className="absolute inset-0 blur-2xl"
          style={{
            background:
              "radial-gradient(circle, rgba(34,255,136,0.12) 0%, transparent 60%)",
          }}
        />
        <FontAwesomeIcon
          icon={faGhost}
          className="relative animate-ghost-float"
          style={{
            fontSize: "84px",
            color: "#f5f5f5",
            filter: "drop-shadow(0 0 18px rgba(34, 255, 136, 0.14))",
          }}
        />
      </div>

      <div className="mt-2 flex flex-col items-center gap-1.5">
        <div
          className="text-[11px] font-medium uppercase text-ink"
          style={{ letterSpacing: "0.42em" }}
        >
          ghost <span className="text-accent">·</span> claude
        </div>
        <div className="text-[13px] text-ink-muted">awaiting input</div>
      </div>
    </div>
  );
}
