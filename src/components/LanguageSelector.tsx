import type { LanguageCode } from '../types';
import { LANGUAGE_OPTIONS } from '../utils/languages';

interface LanguageSelectorProps {
  value: LanguageCode;
  onChange: (code: LanguageCode) => void;
  disabled?: boolean;
}

export function LanguageSelector({ value, onChange, disabled = false }: LanguageSelectorProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span
          id="language-selector-label"
          className="text-sm font-medium text-[#334155]"
        >
          Explanation language
        </span>
        <span className="text-xs text-[#64748B]">
          Voice reads in selected language
        </span>
      </div>
      <div
        role="radiogroup"
        aria-labelledby="language-selector-label"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 bg-[#E9EEF2] rounded-xl"
      >
        {LANGUAGE_OPTIONS.map((lang) => {
          const isActive = value === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              role="radio"
              aria-checked={isActive}
              disabled={disabled}
              onClick={() => onChange(lang.code)}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed ${
                isActive
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-[#334155] hover:bg-white/70 hover:text-[#14213D]'
              }`}
            >
              <span>{lang.englishName}</span>
              {lang.code !== 'en' && (
                <span
                  className={`text-xs font-medium ${
                    isActive ? 'text-teal-100' : 'text-[#64748B]'
                  }`}
                >
                  {lang.nativeName}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
