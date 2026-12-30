import { Application } from 'express';

import { PageController } from './PageController';
import { Journey } from './journey';

/** Adds every page of a journey to the app. */
export const registerJourney = (app: Application, journey: Journey): void => {
  const { errorHandler } = app.locals;

  for (const page of [...journey.pages.map(entry => entry.page), journey.confirmation]) {
    const controller = new PageController(journey, page);
    app.get(page.url, errorHandler(controller.get));
    app.post(page.url, errorHandler(controller.post));
  }
};
