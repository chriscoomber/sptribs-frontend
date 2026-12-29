import config from 'config';
import { Request, Response } from 'express';

import { ResourceReader } from '../../../modules/resourcereader/ResourceReader';
import { DASHBOARD_URL, SIGN_IN_URL, SUBJECT_DETAILS } from '../../../steps/urls';

export const LandingController = (req: Request, res: Response): void => {
  const loginURL = SIGN_IN_URL;
  if (req.session.hasOwnProperty('user')) {
    res.redirect(SUBJECT_DETAILS);
  } else {
    try {
      const resourceLoader = new ResourceReader();
      resourceLoader.Loader('landing');
      const Translations = resourceLoader.getFileContents().translations;

      /**
       * @SystemLanguage
       */
      const en = Translations.en;
      const cy = Translations.cy;

      let SystemContent = en;
      let ToggleLanguage = 'cy';

      if (req.query.hasOwnProperty('lang')) {
        if (req.query['lang'] === 'en') {
          SystemContent = en;
          ToggleLanguage = 'cy';
        } else if (req.query['lang'] === 'cy') {
          SystemContent = cy;
          ToggleLanguage = 'en';
        } else {
          SystemContent = en;
          ToggleLanguage = 'cy';
        }
      }

      res.render('landing.njk', {
        loginURL,
        dashboardURL: DASHBOARD_URL,
        dssUpdateURL: config.get('services.dssUpdate.url'),
        content: SystemContent,
        ToggleLanguage,
      });
    } catch (exception) {
      res.render('error');
    }
  }
};
