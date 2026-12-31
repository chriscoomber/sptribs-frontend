import config from 'config';

import { registerJourneys } from './index';

/** Turns on one flag, or none, and returns the function that handles GET requests for each path that is added. */
const getHandlers = (enabledFlag?: string): Record<string, (req: unknown, res: unknown) => Promise<void>> => {
  const { get } = config;
  jest
    .spyOn(config, 'get')
    .mockImplementation(name => (name.startsWith('featureFlags.') ? name === enabledFlag : get.call(config, name)));

  const app = { get: jest.fn(), post: jest.fn(), locals: { errorHandler: handler => handler } };
  registerJourneys(app as never);
  return Object.fromEntries(app.get.mock.calls);
};

describe('registerJourneys', () => {
  afterEach(() => jest.restoreAllMocks());

  test('the flags are off by default', () => {
    expect(config.get('featureFlags')).toEqual({ exampleJourney: false, newCicPages: false });
  });

  test.each([
    { enabledFlag: undefined, hasExample: false, hasNewCicPages: false },
    { enabledFlag: 'featureFlags.exampleJourney', hasExample: true, hasNewCicPages: false },
    { enabledFlag: 'featureFlags.newCicPages', hasExample: false, hasNewCicPages: true },
  ])('adds only the journeys whose flag is on: $enabledFlag', ({ enabledFlag, hasExample, hasNewCicPages }) => {
    const paths = Object.keys(getHandlers(enabledFlag));
    expect(paths.includes('/parking-appeal/your-details')).toBe(hasExample);
    expect(paths.includes('/subject-details')).toBe(hasNewCicPages);
  });

  test('/parking-appeal starts the example journey, even after submitting one', async () => {
    const session = { journeys: { 'parking-appeal': { submitted: true } }, save: (done: () => void) => done() };
    const redirect = jest.fn();
    await getHandlers('featureFlags.exampleJourney')['/parking-appeal']({ session }, { redirect });

    expect(session.journeys['parking-appeal'].submitted).toBe(false);
    expect(redirect).toHaveBeenCalledWith('/parking-appeal/your-details');
  });
});
