import { syncPageFlag } from '@/core/page-flag';
import { syncCardAssignments } from '@/features/assignments/cards';
import { noteVisit } from '@/features/domains/visited';
import '@/features/assignments/assignments.css';
import { syncTimeUntilDue } from '@/features/due/page';
import '@/features/due/due.css';
import { hideFooter } from '@/features/footer/storage';
import '@/features/footer/footer.css';
import { syncCardGrades } from '@/features/grades/cards';
import '@/features/grades/grades.css';
import { syncGradeBreakdown } from '@/features/grades/sidebar';
import '@/features/grades/sidebar.css';
import { tidyGradesTable } from '@/features/grades/storage';
import '@/features/grades/table.css';
import '@/features/logo/logo.css';
import { hideLogo } from '@/features/logo/storage';
import '@/features/sensus/sensus.css';
import { syncCourseNav } from '@/features/nav/page';
import '@/features/nav/nav.css';
import { syncQuizAnswers } from '@/features/quizzes/page';
import '@/features/quizzes/answers.css';
import { syncReminders } from '@/features/reminders/page';
import { syncSearch } from '@/features/search/page';
import { hideSensus } from '@/features/sensus/storage';
import { syncSidebar } from '@/features/sidebar/page';
import '@/features/sidebar/sidebar.css';
import { syncThemeToPage } from '@/features/themes/page';
import '@/features/themes/theme.css';

export default defineContentScript({
  matches: ['https://*.instructure.com/*'],
  // Canvas embeds some of itself from other instructure.com origins, like New
  // Quizzes (*.quiz-lti-*-prod.instructure.com); theme those frames too.
  allFrames: true,
  matchOriginAsFallback: true,
  // DocViewer (canvadocs, canvadocs-iad-prod, …): PDF annotations' colors
  // carry meaning, so it keeps its own look
  excludeGlobs: ['https://canvadocs*'],
  runAt: 'document_start',
  main() {
    // The background also starts it in tabs already open (domains.ts), and a
    // tab that was loading then may get it both ways. The two share this
    // extension's world in the page, so the second sees the first and stops.
    const world = globalThis as { cppStarted?: boolean };
    if (world.cppStarted) return;
    world.cppStarted = true;
    void syncThemeToPage();
    void syncPageFlag(hideLogo, 'hide-logo');
    void syncPageFlag(hideFooter, 'hide-footer');
    void syncPageFlag(hideSensus, 'hide-sensus');
    void syncPageFlag(tidyGradesTable, 'tidy-grades');
    void syncCardGrades();
    void syncCardAssignments();
    void syncTimeUntilDue();
    void syncGradeBreakdown();
    void syncSidebar();
    void syncCourseNav();
    void syncSearch();
    void syncReminders();
    void syncQuizAnswers();
    noteVisit();
  },
});
