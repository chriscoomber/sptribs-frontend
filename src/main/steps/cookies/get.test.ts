import { mockRequest } from '../../../test/unit/utils/mockRequest';
import { mockResponse } from '../../../test/unit/utils/mockResponse';

import { CookiesGetController } from './get';

describe('CookiesGetController', () => {
  const controller = new CookiesGetController();

  test('shows the page with optional cookies off by default', async () => {
    const res = mockResponse();
    await controller.get(mockRequest(), res);

    expect(res.locals).toMatchObject({ cookiePreferences: { analytics: 'off', apm: 'off' }, isCookiesSaved: false });
    expect(res.render).toHaveBeenCalledWith(__dirname + '/template', expect.anything());
  });

  test('shows the saved preferences', async () => {
    const cookies = { 'frontend-cookie-preferences': '{"analytics":"on","apm":"off"}' };
    const res = mockResponse();
    await controller.get(mockRequest({ cookies, query: { togglesaveCookie: 'true' } }), res);

    expect(res.locals).toMatchObject({ cookiePreferences: { analytics: 'on', apm: 'off' }, isCookiesSaved: true });
  });

  test.each([
    [{ analytics: 'on', apm: 'off' }, '{"analytics":"on","apm":"off"}'],
    [{ analytics: 'off', apm: 'on' }, '{"analytics":"off","apm":"on"}'],
    [{ analytics: 'unknown', apm: 'on' }, '{"analytics":"off","apm":"on"}'],
  ])('saves the preferences %p for a year', async (query, expected) => {
    const res = mockResponse();
    await controller.get(mockRequest({ query }), res);

    const oneYear = 365 * 24 * 60 * 60 * 1000;
    expect(res.cookie).toHaveBeenCalledWith(
      'frontend-cookie-preferences',
      expected,
      expect.objectContaining({ maxAge: oneYear })
    );
    expect(res.redirect).toHaveBeenCalledWith('/cookies?togglesaveCookie=true');
    expect(res.render).not.toHaveBeenCalled();
  });
});
