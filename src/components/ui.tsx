import { useEffect, useRef } from "react";

export function Spark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 1.6 13.9 9.2 21.6 12 13.9 14.8 12 22.4 10.1 14.8 2.4 12 10.1 9.2z" />
    </svg>
  );
}

export function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M7 10V8a5 5 0 0 1 10 0v2h1.2A1.8 1.8 0 0 1 20 11.8v8.4A1.8 1.8 0 0 1 18.2 22H5.8A1.8 1.8 0 0 1 4 20.2v-8.4A1.8 1.8 0 0 1 5.8 10zm2 0h6V8a3 3 0 0 0-6 0z" />
    </svg>
  );
}

export function IconPeople() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm8 .5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5zM3.5 19c.3-2.6 2.4-4 4.5-4s4.2 1.4 4.5 4zm8.2-4.2c.7-.2 1.5-.3 2.3-.3 1.8 0 3.6 1 4 3.5h-4.6a5 5 0 0 0-1.7-3.2z" />
    </svg>
  );
}

export function IconClap() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="m4 9 2.2-3.2 3.1 2.1L7.2 11zm6.2-4.4 2.4-1.5 3.2 4.2-2.5 1.4zM14.2 3.2 16.6 2l3.4 5.2-2.4 1.3zM3 12.5h18V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  );
}

export function IconFilm() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm1 2v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2zM16 7v2h2V7zm0 4v2h2v-2zm0 4v2h2v-2z" />
    </svg>
  );
}

export function IconUpload() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 4.2 7.2 9h3.1V16h3.4V9h3.1zM5 18.5h14V21H5z" />
    </svg>
  );
}

export function IconPlay() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M8 5.5v13l11-6.5z" />
    </svg>
  );
}

export function IconBook() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v16H7.5A2.5 2.5 0 0 0 5 20.5zM7.5 20H20v2H7.5A2.5 2.5 0 0 1 5 19.5V20z" />
    </svg>
  );
}

export function Toggle({ on, onChange, label, testId }: { on: boolean; onChange: (value: boolean) => void; label: string; testId?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      data-testid={testId}
      className={on ? "toggle on" : "toggle"}
      onClick={() => onChange(!on)}
    >
      <span className="knob" />
    </button>
  );
}

export function AutoArea({
  value,
  onChange,
  onBlur,
  label,
  testId,
  minRows = 2,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  label: string;
  testId?: string;
  minRows?: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={minRows}
      className="plain"
      aria-label={label}
      data-testid={testId}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
    />
  );
}

export function Portrait({ url, name, size = 92 }: { url: string | null; name: string; size?: number }) {
  if (url) return <img className="avatar" src={url} alt="" style={{ width: size, height: size }} />;
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
  return (
    <span className="avatar avatar-fallback" style={{ width: size, height: size }} aria-hidden="true">
      {initials || "•"}
    </span>
  );
}

export function VerticalFrame({
  imageUrl,
  label,
  timeRange,
  onUpload,
}: {
  imageUrl: string | null;
  label: string;
  timeRange?: string;
  onUpload?: (file: File) => void;
}) {
  return (
    <div className="frame">
      {imageUrl ? (
        <>
          <img className="frame-blur" src={imageUrl} alt="" />
          <img className="frame-sharp" src={imageUrl} alt={`${label} still`} />
        </>
      ) : (
        <div className="frame-empty">
          <span>{label}</span>
          <small>9:16</small>
        </div>
      )}
      <span className="frame-tag">
        {label}
        {timeRange ? ` · ${timeRange}` : ""}
      </span>
      {onUpload && (
        <label className="frame-upload">
          {imageUrl ? "Replace" : "Upload"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) onUpload(file);
            }}
          />
        </label>
      )}
    </div>
  );
}
