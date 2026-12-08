import React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

const INPUT_CLASS =
  "w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent";
const LABEL_CLASS =
  "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";

// Full class names are spelled out so Tailwind keeps them in the build
const SECTION_COLORS = {
  indigo: {
    border: "border-indigo-200 dark:border-indigo-800",
    hover: "hover:bg-indigo-50 dark:hover:bg-indigo-900/20",
    text: "text-indigo-700 dark:text-indigo-300",
  },
  emerald: {
    border: "border-emerald-200 dark:border-emerald-800",
    hover: "hover:bg-emerald-50 dark:hover:bg-emerald-900/20",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  amber: {
    border: "border-amber-200 dark:border-amber-800",
    hover: "hover:bg-amber-50 dark:hover:bg-amber-900/20",
    text: "text-amber-700 dark:text-amber-300",
  },
  cyan: {
    border: "border-cyan-200 dark:border-cyan-800",
    hover: "hover:bg-cyan-50 dark:hover:bg-cyan-900/20",
    text: "text-cyan-700 dark:text-cyan-300",
  },
  violet: {
    border: "border-violet-200 dark:border-violet-800",
    hover: "hover:bg-violet-50 dark:hover:bg-violet-900/20",
    text: "text-violet-700 dark:text-violet-300",
  },
  rose: {
    border: "border-rose-200 dark:border-rose-800",
    hover: "hover:bg-rose-50 dark:hover:bg-rose-900/20",
    text: "text-rose-700 dark:text-rose-300",
  },
};

/** Collapsible, colored section of the properties panel. */
export const Section: React.FC<{
  title: React.ReactNode;
  color: keyof typeof SECTION_COLORS;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, color, open, onToggle, children }) => {
  const c = SECTION_COLORS[color];
  return (
    <div className={`border rounded-lg ${c.border}`}>
      <button
        onClick={onToggle}
        className={`w-full flex items-center justify-between p-3 text-left transition-colors ${c.hover}`}
      >
        <div className={`flex items-center space-x-2 text-sm font-medium ${c.text}`}>
          {title}
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-gray-600 dark:text-gray-300" />
        ) : (
          <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-300" />
        )}
      </button>
      {open && <div className={`p-3 border-t space-y-3 ${c.border}`}>{children}</div>}
    </div>
  );
};

/** Labeled text input, or textarea when `rows` is given. */
export const TextField: React.FC<{
  label: React.ReactNode;
  value: string | number;
  onValue: (value: string) => void;
  onBlur?: (value: string) => void;
  rows?: number;
  type?: "text" | "number";
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
}> = ({ label, value, onValue, onBlur, rows, ...inputProps }) => (
  <div>
    <label className={LABEL_CLASS}>{label}</label>
    {rows ? (
      <textarea
        value={value}
        onChange={(e) => onValue(e.target.value)}
        onBlur={(e) => onBlur?.(e.target.value)}
        className={INPUT_CLASS}
        rows={rows}
        placeholder={inputProps.placeholder}
      />
    ) : (
      <input
        type="text"
        {...inputProps}
        value={value}
        onChange={(e) => onValue(e.target.value)}
        onBlur={(e) => onBlur?.(e.target.value)}
        className={INPUT_CLASS}
      />
    )}
  </div>
);

export const CheckboxField: React.FC<{
  label: React.ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  onBlur?: () => void;
}> = ({ label, checked, onChange, onBlur }) => (
  <label className="flex items-center">
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      onBlur={onBlur}
      className="mr-2 h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
    />
    <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
  </label>
);

export const SelectField: React.FC<{
  label: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  options: { value: string; label: string }[];
}> = ({ label, value, onChange, onBlur, options }) => (
  <div>
    <label className={LABEL_CLASS}>{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      className={INPUT_CLASS}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
);

const BROKEN_IMAGE_SRC =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0ibHVjaWRlIGx1Y2lkZS1pbWFnZS1vZmYiPjxsaW5lIHgxPSIyIiB5MT0iMiIgeDI9IjIyIiB5Mj0iMjIiLz48cGF0aCBkPSJNMTAuNSAxMC41IDQgNSIvPjxwYXRoIGQ9Im0xNCAxNCA1IDUiLz48cGF0aCBkPSJNMTYuNSA3LjVDMTggOSAyMSAxMi41IDIxIDEyLjVjMCAwLTEuODggMi0zLjUgMy41Ii8+PHBhdGggZD0iTTIgMTIuNUMyIDEyLjUgNS41IDcgOS41IDVNNSAyMWgxNC4zNGE0IDQgMCAwIDAgMS42Ni03LjI1TTMgM2gxOCIvPjwvc3ZnPg==";

/** Small image preview that shows a placeholder when the URL is broken. */
export const ImagePreview: React.FC<{ src: string; alt: string; label: string }> = ({
  src,
  alt,
  label,
}) => (
  <div className="mt-2">
    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{label}</p>
    <div className="relative bg-gray-100 dark:bg-gray-700 rounded-lg p-2 w-32 h-32 mx-auto">
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-contain"
        onError={(e) => {
          e.currentTarget.src = BROKEN_IMAGE_SRC;
        }}
      />
    </div>
  </div>
);
