import { Application } from 'express';
import Negotiator from 'negotiator';

import type { AppRequest } from '../../app/controller/AppRequest';
import type { Language } from '../../steps/common/common.content';

/**
 * Module that enables toggling between languages
 */
export class LanguageToggle {
  static supportedLanguages = ['en', 'cy'];

  public enableFor(app: Application): void {
    app.use((req, res, next) => {
      if (req.method === 'GET' && req.query['lng']) {
        const requestedLanguage = req.query['lng'] as string;

        if (LanguageToggle.supportedLanguages.includes(requestedLanguage)) {
          req.session['lang'] = requestedLanguage;
        }
      }
      next();
    });
  }
}

/**
 * The language the user has chosen for the service, or English if they haven't chosen. Unlike `getPreferredLanguage`, this
 * ignores the browser's language.
 */
export const getChosenLanguage = (req: AppRequest): Language => (req.session.lang === 'cy' ? 'cy' : 'en');

/** The language to show a page in: the one just chosen, or else the one chosen earlier, or else the browser's. */
export const getPreferredLanguage = (req: AppRequest): Language => {
  const requestedLanguage = req.query['lng'] as string;
  if (LanguageToggle.supportedLanguages.includes(requestedLanguage)) {
    return requestedLanguage as Language;
  }

  if (req.session?.lang) {
    return req.session.lang as Language;
  }

  const negotiator = new Negotiator(req);
  return (negotiator.language(LanguageToggle.supportedLanguages) || 'en') as Language;
};
