"use client";

import { FileUp } from "lucide-react";
import { useState } from "react";

type Props = {
  label: string;
  hint?: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  primary?: boolean;
  onFiles: (files: File[]) => void;
};

/** A file button that also takes files dropped onto it. */
export function FileDrop({ label, hint, accept, multiple, disabled, primary, onFiles }: Props) {
  const [over, setOver] = useState(false);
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
        const files = [...e.dataTransfer.files];
        if (!disabled && files.length) onFiles(multiple ? files : files.slice(0, 1));
      }}
    >
      <span className={`btn pointer-events-none ${primary ? "btn-primary" : ""} ${disabled ? "opacity-50" : ""}`}>
        <FileUp size={16} aria-hidden /> {label}
      </span>
      {hint && <span className="text-[0.9375rem] text-muted">{hint}</span>}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) onFiles(files);
        }}
      />
    </label>
  );
}
