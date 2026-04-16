import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperPlane, faStop } from "@fortawesome/free-solid-svg-icons";

export type InputStatus = "idle" | "streaming" | "offline";

type Props = {
  onSend: (text: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  status: InputStatus;
  topSlot?: ReactNode;
};

export default function PromptInput({ onSend, onStop, disabled, status, topSlot }: Props) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const autoGrow = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(ta.scrollHeight, 180) + "px";
  };

  useEffect(autoGrow, [value]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const canSend = value.trim().length > 0 && !disabled;
  const showStop = status === "streaming" && Boolean(onStop);

  return (
    <div
      className="fixed inset-x-0 bottom-0 pt-4"
      style={{
        zIndex: 40,
        paddingLeft: "max(12px, env(safe-area-inset-left))",
        paddingRight: "max(12px, env(safe-area-inset-right))",
        paddingBottom: "max(14px, env(safe-area-inset-bottom))",
      }}
    >
      <div className="mx-auto flex max-w-2xl flex-col gap-2 px-4 sm:px-6">
        {topSlot}
        <form
          onSubmit={submit}
          className="glass-panel flex items-end gap-2.5 rounded-[22px] px-3 py-2.5"
        >
          {/* Status dot */}
          <div className="flex h-9 w-5 shrink-0 items-center justify-center">
            <StatusDot status={status} />
          </div>

          {/* Textarea */}
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            rows={1}
            placeholder="type"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="flex-1 resize-none bg-transparent py-[9px] text-[15px] text-ink placeholder:text-ink-faint focus:outline-none disabled:opacity-50"
            style={{
              fontFamily:
                '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
              maxHeight: 180,
              lineHeight: 1.45,
            }}
          />

          {/* Send / Stop button */}
          {showStop ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="stop"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-accent transition-all duration-200 hover:scale-105 active:scale-95"
              style={{
                background: "rgba(34, 255, 136, 0.08)",
                border: "1px solid rgba(34, 255, 136, 0.45)",
                boxShadow: "0 0 14px rgba(34, 255, 136, 0.18)",
              }}
            >
              <FontAwesomeIcon icon={faStop} style={{ fontSize: 11 }} />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="send"
              className={[
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200",
                canSend
                  ? "text-black hover:scale-105 active:scale-95"
                  : "text-ink-faint cursor-not-allowed",
              ].join(" ")}
              style={
                canSend
                  ? {
                      background: "#22ff88",
                      boxShadow:
                        "0 0 18px rgba(34, 255, 136, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.3)",
                    }
                  : {
                      background: "rgba(255, 255, 255, 0.04)",
                      border: "1px solid rgba(255, 255, 255, 0.05)",
                    }
              }
            >
              <FontAwesomeIcon icon={faPaperPlane} style={{ fontSize: 13 }} />
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

function StatusDot({ status }: { status: InputStatus }) {
  if (status === "offline") {
    return (
      <span
        aria-label="offline"
        className="block h-2 w-2 rounded-full"
        style={{ background: "#525252" }}
      />
    );
  }
  return (
    <span
      aria-label={status === "streaming" ? "streaming" : "ready"}
      className={`block h-2 w-2 rounded-full ${status === "streaming" ? "animate-pulse-dot" : ""}`}
      style={{
        background: "#22ff88",
        boxShadow:
          status === "streaming"
            ? "0 0 10px rgba(34, 255, 136, 0.7)"
            : "0 0 8px rgba(34, 255, 136, 0.45)",
      }}
    />
  );
}
