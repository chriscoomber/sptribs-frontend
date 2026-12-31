/**
 * Works out which pages a user goes through, and which one comes next.
 */
import { omitBy, pickBy } from 'lodash';

import { Journey } from './journey';
import { Page, PagePath, isQuestionPage } from './page';
import { AcceptedAnswers, JourneyState } from './state';

/**
 * The pages this user goes through, given their answers so far. Answers from a page that isn't on the route are ignored,
 * so an answer given before the user changed their mind can't affect later pages.
 */
export const getRoute = <Answers>(journey: Journey<Answers>, accepted: AcceptedAnswers<Answers>): Page<Answers>[] => {
  const route: Page<Answers>[] = [];
  let answers: Partial<Answers> = {};
  for (const { page, showWhen } of journey.pages) {
    if (!showWhen || showWhen(answers)) {
      route.push(page);
      answers = { ...answers, ...accepted[page.path] };
    }
  }
  return [...route, journey.checkYourAnswers];
};

/** The furthest page the user can open: the first one still to be completed, or else the last page. */
const getFurthestPage = <Answers>(route: Page<Answers>[], accepted: AcceptedAnswers<Answers>): Page<Answers> =>
  route.find(page => isQuestionPage(page) && !accepted[page.path]) ?? route[route.length - 1];

/** Where to send a user who can't have the page at `path`, or undefined if they can. */
export const getRedirect = <Answers>(
  journey: Journey<Answers>,
  state: JourneyState<Answers>,
  path: PagePath
): PagePath | undefined => {
  if (state.submitted) {
    return path === journey.confirmation.path ? undefined : journey.confirmation.path;
  }

  const route = getRoute(journey, state.accepted);
  const furthest = getFurthestPage(route, state.accepted);
  const allowed = route.slice(0, route.indexOf(furthest) + 1);
  return allowed.some(page => page.path === path) ? undefined : furthest.path;
};

/** The page after `path`. Check your answers has none, because the user submits from there. */
export const getNextPage = <Answers>(
  journey: Journey<Answers>,
  state: JourneyState<Answers>,
  path: PagePath
): PagePath | undefined => {
  const route = getRoute(journey, state.accepted);
  return route[route.findIndex(page => page.path === path) + 1]?.path;
};

/**
 * Where to go after changing an answer from check your answers. That is straight back, unless the change means there are
 * new questions to answer first.
 */
export const getNextPageAfterChange = <Answers>(journey: Journey<Answers>, state: JourneyState<Answers>): PagePath =>
  getFurthestPage(getRoute(journey, state.accepted), state.accepted).path;

/**
 * The accepted answers after someone completes the page at `path`. Changing an answer can take later pages off the route,
 * so their answers are left out, and returned separately to be removed from CCD.
 */
export const acceptAnswers = <Answers>(
  journey: Journey<Answers>,
  accepted: AcceptedAnswers<Answers>,
  path: PagePath,
  answers: Partial<Answers>
): { accepted: AcceptedAnswers<Answers>; removed: AcceptedAnswers<Answers> } => {
  const updated = { ...accepted, [path]: answers };
  const route = getRoute(journey, updated);
  const isOnRoute = (_answers: Partial<Answers>, pagePath: string) => route.some(page => page.path === pagePath);

  return { accepted: pickBy(updated, isOnRoute), removed: omitBy(updated, isOnRoute) };
};
