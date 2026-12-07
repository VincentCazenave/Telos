import { daysInYear, MOOD_LABELS, MOODS, type Mood, type Wrap } from '@telos/shared';
import { monthName } from '../core/format';
import { FR } from '../i18n/fr';
import { decimal } from '../insights/correlations-view';

/** Fond d'un écran : couleur principale, couleur d'humeur, ou surface. */
export type Tone = 'primary' | 'surface' | `mood-${Mood}`;

export interface Bar {
  label: string;
  value: number;
  percent: number;
  mood: Mood;
}

export interface Slide {
  id: string;
  tone: Tone;
  eyebrow: string;
  title: string;
  lines: string[];
  /** Le compagnon apparaît sur l'intro et la fin, à cette humeur. */
  companionMood?: Mood;
  bars?: Bar[];
  quote?: string;
}

const t = FR.wrap;
const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Écrans du wrap ; ceux qui n'ont rien à montrer sont retirés. */
export function wrapSlides(w: Wrap): Slide[] {
  const slides: Slide[] = [
    {
      id: 'intro',
      tone: 'primary',
      eyebrow: t.introEyebrow,
      title: t.introTitle(w.year),
      lines: [t.introText],
      companionMood: 5,
    },
  ];

  if (w.daysNoted > 0) {
    slides.push({
      id: 'days',
      tone: 'surface',
      eyebrow: t.daysEyebrow,
      title: t.daysTitle(w.daysNoted),
      lines: [t.daysText(daysInYear(w.year)), t.streak(w.longestStreak)],
    });
  }

  if (w.topMood !== null && w.averageMood !== null) {
    const max = Math.max(...MOODS.map((m) => w.distribution[m]), 1);
    slides.push({
      id: 'mood',
      tone: `mood-${w.topMood}`,
      eyebrow: t.moodEyebrow,
      title: t.moodTitle(MOOD_LABELS[w.topMood]),
      lines: [t.moodAverage(decimal(w.averageMood))],
      bars: [...MOODS].reverse().map((m) => ({
        label: MOOD_LABELS[m],
        value: w.distribution[m],
        percent: (w.distribution[m] / max) * 100,
        mood: m,
      })),
    });
  }

  if (w.bestMonth) {
    slides.push({
      id: 'best-month',
      tone: 'mood-5',
      eyebrow: t.bestMonthEyebrow,
      title: capitalize(monthName(w.bestMonth)),
      lines: [t.bestMonthText],
    });
  }

  if (w.goals.day.total + w.goals.month.total + w.goals.year.total > 0) {
    const lines: string[] = [];
    if (w.goals.year.total) lines.push(t.goalsYear(w.goals.year.done, w.goals.year.total));
    if (w.goals.month.total) lines.push(t.goalsMonth(w.goals.month.done, w.goals.month.total));
    slides.push({
      id: 'goals',
      tone: 'primary',
      eyebrow: t.goalsEyebrow,
      title: t.goalsTitle(w.goals.day.done),
      lines,
    });
  }

  if (w.topGoal && (w.topGoal.steps > 0 || w.topGoal.done)) {
    slides.push({
      id: 'top-goal',
      tone: 'surface',
      eyebrow: t.topGoalEyebrow,
      title: w.topGoal.title,
      lines: [
        ...(w.topGoal.steps > 0 ? [t.topGoalSteps(w.topGoal.steps)] : []),
        ...(w.topGoal.done ? [t.topGoalDone] : []),
      ],
    });
  }

  if (w.busiestMonth) {
    slides.push({
      id: 'rhythm',
      tone: 'mood-4',
      eyebrow: t.rhythmEyebrow,
      title: t.rhythmTitle(monthName(w.busiestMonth)),
      lines: [
        t.rhythmText(w.busiestMonthDone),
        ...(w.bestWeekday !== null ? [t.weekday(FR.moods.weekdaysLong[w.bestWeekday] ?? '')] : []),
      ],
    });
  }

  if (w.highlight) {
    slides.push({
      id: 'highlight',
      tone: 'surface',
      eyebrow: t.highlightEyebrow,
      title: '',
      quote: w.highlight,
      lines: [t.highlightText(w.reviewsWritten)],
    });
  }

  slides.push({
    id: 'outro',
    tone: 'primary',
    eyebrow: t.outroEyebrow(w.year),
    title: t.outroTitle(String(Number(w.year) + 1)),
    lines: [t.outroText],
    companionMood: 5,
  });
  return slides;
}
