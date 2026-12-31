import { Response } from 'express';

import { PARKING_APPEAL, ParkingAnswers } from '../../test/example-journey/journey';
import { BEFORE_YOU_SUBMIT } from '../../test/example-journey/pages/before-you-submit';
import { YOUR_DETAILS } from '../../test/example-journey/pages/your-details';
import { AppRequest } from '../app/controller/AppRequest';

import { PageController } from './PageController';
import { Journey } from './journey';
import { registerJourney } from './register';

/** Adds the journey to a stand-in for the app, and opens a page of it. Returns how the app responded. */
const openPage = async (journey: Journey<ParkingAnswers>, path: string) => {
  const app = { get: jest.fn(), post: jest.fn(), locals: { errorHandler: handler => handler } };
  registerJourney(app as never, journey);

  const [, handleGet] = app.get.mock.calls.find(([addedPath]) => addedPath === path);
  const res = { redirect: jest.fn(), send: jest.fn() };
  await handleGet({ session: {}, query: {} }, res);
  return res;
};

describe('registerJourney', () => {
  test("uses a page's own controller if it has one, and PageController if it doesn't", async () => {
    class HelloController<Answers> extends PageController<Answers> {
      public async get(_req: AppRequest, res: Response): Promise<void> {
        res.send(`Hello from ${this.page.path}`);
      }
    }
    const journey: Journey<ParkingAnswers> = {
      ...PARKING_APPEAL,
      pages: [{ page: YOUR_DETAILS }, { page: { ...BEFORE_YOU_SUBMIT, controller: HelloController } }],
    };

    expect((await openPage(journey, BEFORE_YOU_SUBMIT.path)).send).toHaveBeenCalledWith(
      `Hello from ${BEFORE_YOU_SUBMIT.path}`
    );
    // The user hasn't started, so PageController sends them somewhere else.
    expect((await openPage(PARKING_APPEAL, BEFORE_YOU_SUBMIT.path)).redirect).toHaveBeenCalled();
  });
});
