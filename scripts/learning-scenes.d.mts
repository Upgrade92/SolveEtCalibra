import type { Locator, Page } from '@playwright/test'
import type { Episode } from '../src/learning/episodes'
export function playLesson(
  page: Page,
  episode: Episode,
  take: (target: Locator, action?: () => Promise<unknown>) => Promise<void>,
): Promise<void>
