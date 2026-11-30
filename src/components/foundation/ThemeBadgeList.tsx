'use client';

import type { ThemeId } from '@/lib/schemas/foundation';
import { themeStyle } from '@/lib/utils/theme';
import { useThemeVocabulary } from '@/lib/tenant/TenantProvider';

interface ThemeBadgeListProps {
  themeIds: ThemeId[];
  size?: 'sm' | 'md';
  /** "detailed" renders icon + label + description in a vertical list (used in FitAnalysis) */
  variant?: 'inline' | 'detailed';
}

export default function ThemeBadgeList({
  themeIds,
  size = 'md',
  variant = 'inline',
}: ThemeBadgeListProps) {
  // The reading organisation's themes. An id its vocabulary does not define is
  // still shown, under its own id: it is stored data, and hiding it hides a fact.
  const themes = useThemeVocabulary();
  if (variant === 'detailed') {
    return (
      <>
        {themeIds.map((themeId) => {
          const color = themes.color(themeId);
          const description = themes.get(themeId)?.description;
          return (
            <div key={themeId} className="flex items-center gap-2">
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-sm"
                style={{ backgroundColor: themeStyle(color).backgroundColor }}
              >
                {themes.icon(themeId)}
              </span>
              <div>
                <span className="heading-detail">{themes.label(themeId)}</span>
                {description && (
                  <span className="block text-sm text-text-muted">{description}</span>
                )}
              </div>
            </div>
          );
        })}
      </>
    );
  }

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm font-medium';

  return (
    <>
      {themeIds.map((themeId) => {
        return (
          <span
            key={themeId}
            className={`inline-flex items-center gap-1 rounded-full ${sizeClasses}`}
            style={themeStyle(themes.color(themeId))}
          >
            {themes.icon(themeId)} {themes.label(themeId)}
          </span>
        );
      })}
    </>
  );
}
