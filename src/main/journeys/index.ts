/**
 * Adds the journeys to the app. Those behind a feature flag are off unless it is turned on, which is explained in
 * docs/running-and-testing.md.
 */
import config from 'config';
import { Application, Response } from 'express';

import { AppRequest } from '../app/controller/AppRequest';
import { saveSession } from '../journey/PageController';
import { registerJourney } from '../journey/register';
import { startJourney } from '../journey/state';

import { NEW_CIC_APPEAL } from './new-cic-appeal/journey';

export const registerJourneys = (app: Application): void => {
  if (config.get<boolean>('featureFlags.newCicPages')) {
    // These have the same paths as the old pages. Express uses whichever was added first.
    registerJourney(app, NEW_CIC_APPEAL);
  }
  if (config.get<boolean>('featureFlags.exampleJourney')) {
    registerExampleJourney(app);
  }
};

/** Adds the example journey, along with `/parking-appeal`, which starts it. */
const registerExampleJourney = (app: Application): void => {
  // Loaded here, not at the top of the file, so that the app doesn't need anything from `src/test` unless the flag is on.
  const { PARKING_APPEAL } =
    require('../../test/example-journey/journey') as typeof import('../../test/example-journey/journey');

  registerJourney(app, PARKING_APPEAL);
  app.get(
    '/parking-appeal',
    app.locals.errorHandler(async (req: AppRequest, res: Response) => {
      startJourney(req.session, PARKING_APPEAL);
      await saveSession(req);
      res.redirect(PARKING_APPEAL.pages[0].page.path);
    })
  );
};
