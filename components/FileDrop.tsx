"use client";

import { FileUp } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";

type Props = {
  label: string;
  hint?: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  primary?: boolean;
  onFiles: (files: File[]) => void;
};

const fits = (file: File, accept: string) => {
  const kinds = accept.split(",").map((k) => k.trim());
  // Not every system knows the type of a file, so its ending counts too.
  return kinds.some((k) => file.type === k || file.name.toLowerCase().endsWith(k.startsWith(".") ? k : `.${k.split("/")[1]}`));
};

/** A file button that also takes files dropped onto it. */
export function FileDrop({ label, hint, accept, multiple, disabled, primary, onFiles }: Props) {
  const { t } = useI18n();
  const [over, setOver] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const take = (all: File[]) => {
    const files = all.filter((f) => fits(f, accept));
    setWrong(all.find((f) => !files.includes(f))?.name ?? null);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };
  return (
    <label
      data-over={over || undefined}
      className="drop"
      onDragOver={(e) => {
        e.preventDefault();
        setOver(!disabled);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        if (!disabled) take([...e.dataTransfer.files]);
      }}
    >
      <span className={`btn pointer-events-none ${primary ? "btn-primary" : ""} ${disabled ? "opacity-50" : ""}`}>
        <FileUp size={16} aria-hidden /> {label}
      </span>
      {hint && <span className="text-[0.9375rem] text-muted">{hint}</span>}
      {wrong && (
        <span role="alert" className="basis-full text-[0.9375rem] text-alert">
          {t.programs.wrongType(wrong)}
        </span>
      )}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          take(files);
        }}
      />
    </label>
  );
}
