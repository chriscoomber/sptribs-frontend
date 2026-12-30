import autobind from 'autobind-decorator';
import config from 'config';
import { Response } from 'express';

import { AppRequest } from '../../app/controller/AppRequest';
import { GetController } from '../../app/controller/GetController';
import { COOKIES } from '../urls';

import { generateContent } from './content';

const PREFERENCES_COOKIE = 'frontend-cookie-preferences';
const ONE_DAY_IN_MS = 24 * 60 * 60 * 1000;

/**
 * The cookies page. In most browsers `assets/js/cookie.ts` handles its form. Without JavaScript the browser submits the
 * form to this page's own address instead, and this controller saves the answers.
 */
@autobind
export class CookiesGetController extends GetController {
  constructor() {
    super(__dirname + '/template', generateContent);
  }

  public async get(req: AppRequest, res: Response): Promise<void> {
    const { analytics, apm, togglesaveCookie } = req.query;

    if (analytics !== undefined && apm !== undefined) {
      const preferences = { analytics: onOrOff(analytics), apm: onOrOff(apm) };
      res.cookie(PREFERENCES_COOKIE, JSON.stringify(preferences), {
        maxAge: Number(config.get('cookies.expiryTime')) * ONE_DAY_IN_MS,
        httpOnly: false,
        encode: String,
        secure: true,
      });
      return res.redirect(`${COOKIES}?togglesaveCookie=true`);
    }

    const savedPreferences = req.cookies[PREFERENCES_COOKIE];
    res.locals.cookiePreferences = savedPreferences ? JSON.parse(savedPreferences) : { analytics: 'off', apm: 'off' };
    res.locals.isCookiesSaved = togglesaveCookie === 'true';
    await super.get(req, res);
  }
}

const onOrOff = (value: unknown): 'on' | 'off' => (value === 'on' ? 'on' : 'off');
