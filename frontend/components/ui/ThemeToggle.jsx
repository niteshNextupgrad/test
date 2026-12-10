'use client';

import { useState } from 'react';
import { Monitor, Moon, Sun, ChevronDown } from 'lucide-react';
import { useTheme } from './ThemeProvider';

const choices = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

export default function ThemeToggle() {
  const { theme, resolvedTheme, setTheme, mounted } = useTheme();
  const [open, setOpen] = useState(false);
  const active = choices.find((choice) => choice.value === theme) || choices[0];
  const ActiveIcon = active.Icon;

  return (
    <div className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Colour theme: ${mounted ? active.label : 'Light'}. Choose theme`}
        title="Choose colour theme"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
        className="inline-flex items-center gap-1 rounded-full p-2 text-ink transition hover:bg-sand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 sm:px-2.5"
      >
        <ActiveIcon className="h-5 w-5" aria-hidden="true" />
        <ChevronDown className="hidden h-3.5 w-3.5 sm:block" aria-hidden="true" />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close theme menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            role="menu"
            aria-label="Colour theme"
            className="absolute right-0 top-full z-50 mt-2 w-44 rounded-xl border border-line bg-surface p-1.5 text-ink shadow-xl"
          >
            {choices.map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={theme === value}
                onClick={() => {
                  setTheme(value);
                  setOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  theme === value ? 'bg-sand font-semibold text-ink' : 'text-ink-soft hover:bg-sand hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
                {theme === value && <span className="ml-auto text-xs" aria-hidden="true">✓</span>}
              </button>
            ))}
            <p className="px-3 pb-1 pt-2 text-[10px] text-ink-mute">
              {mounted ? `Currently ${resolvedTheme} appearance` : 'Choose appearance'}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
