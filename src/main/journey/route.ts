import { omitBy, pickBy } from 'lodash';

import { Journey } from './journey';
import { Page, PageUrl, isQuestionPage } from './page';
import { AcceptedAnswers, JourneyState } from './state';

type AcceptedByPage = JourneyState['accepted'];

/**
 * The pages this user goes through, given their answers so far. Answers from a page that isn't on the route are ignored,
 * so an answer given before the user changed their mind can't affect later pages.
 */
export const getRoute = (journey: Journey, accepted: AcceptedByPage): Page[] => {
  const route: Page[] = [];
  let answers: AcceptedAnswers = {};
  for (const { page, showWhen } of journey.pages) {
    if (!showWhen || showWhen(answers)) {
      route.push(page);
      answers = { ...answers, ...accepted[page.url] };
    }
  }
  return route;
};

/** The furthest page the user can open: the first one still to be completed, or else the last page. */
const getFurthestPage = (route: Page[], accepted: AcceptedByPage): Page =>
  route.find(page => isQuestionPage(page) && !accepted[page.url]) ?? route[route.length - 1];

/** Where to send a user who can't have the page at `url`, or undefined if they can. */
export const getRedirect = (journey: Journey, state: JourneyState, url: PageUrl): PageUrl | undefined => {
  if (state.submitted) {
    return url === journey.confirmation.url ? undefined : journey.confirmation.url;
  }

  const route = getRoute(journey, state.accepted);
  const furthest = getFurthestPage(route, state.accepted);
  const allowed = route.slice(0, route.indexOf(furthest) + 1);
  return allowed.some(page => page.url === url) ? undefined : furthest.url;
};

/** The page after `url`. The last page has none, because the user submits from there. */
export const getNextPage = (journey: Journey, state: JourneyState, url: PageUrl): PageUrl | undefined => {
  const route = getRoute(journey, state.accepted);
  return route[route.findIndex(page => page.url === url) + 1]?.url;
};

/**
 * Where to go after changing an answer from check your answers. That is straight back, unless the change means there are
 * new questions to answer first.
 */
export const getNextPageAfterChange = (journey: Journey, state: JourneyState): PageUrl =>
  getFurthestPage(getRoute(journey, state.accepted), state.accepted).url;

/**
 * The accepted answers after someone completes the page at `url`. Changing an answer can take later pages off the route,
 * so their answers are left out, and returned separately to be removed from CCD.
 */
export const acceptAnswers = (
  journey: Journey,
  accepted: AcceptedByPage,
  url: PageUrl,
  answers: AcceptedAnswers
): { accepted: AcceptedByPage; removed: AcceptedByPage } => {
  const updated = { ...accepted, [url]: answers };
  const route = getRoute(journey, updated);
  const isOnRoute = (_answers: AcceptedAnswers, pageUrl: string) => route.some(page => page.url === pageUrl);

  return { accepted: pickBy(updated, isOnRoute), removed: omitBy(updated, isOnRoute) };
};
