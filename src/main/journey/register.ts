/**
 * Adds journeys to the app.
 */
import { Application, Response } from 'express';

import { AppRequest } from '../app/controller/AppRequest';

import { PageController } from './PageController';
import { Journey } from './journey';

/** Adds every page of a journey to the app. A page is handled by `PageController`, unless it has its own controller. */
export const registerJourney = <Answers>(app: Application, journey: Journey<Answers>): void => {
  const { errorHandler } = app.locals;
  const pages = [...journey.pages.map(entry => entry.page), journey.checkYourAnswers, journey.confirmation];

  for (const page of pages) {
    const { controller: Controller = PageController } = page;
    const controller = new Controller(journey, page);
    app.get(
      page.path,
      errorHandler((req: AppRequest, res: Response) => controller.get(req, res))
    );
    app.post(
      page.path,
      errorHandler((req: AppRequest, res: Response) => controller.post(req, res))
    );
  }
};
