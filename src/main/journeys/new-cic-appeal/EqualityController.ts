/**
 * Sends users to HMCTS's equality questionnaire, and brings them back.
 *
 * The questionnaire is a separate service called PCQ (protected characteristics questions). Answering it is optional, and
 * its answers never come back to us. We only keep the ID of the questionnaire, which is saved with the appeal.
 */
import axios from 'axios';
import config from 'config';
import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

import { CaseDate } from '../../app/case/case';
import { AppRequest } from '../../app/controller/AppRequest';
import { PageController, saveSession } from '../../journey/PageController';
import { acceptAnswers, getNextPage, getRedirect } from '../../journey/route';
import { JourneyState, getJourneyState, mergePages } from '../../journey/state';
import { getChosenLanguage } from '../../modules/i18n';
import { createToken } from '../../steps/edge-case/equality/createToken';

import type { CicAnswers } from './journey';

/** In the query string when the questionnaire sends the user back to us. */
const FINISHED = 'finished';

/** How long to wait to hear whether the questionnaire is available, before leaving it out. */
const HEALTH_CHECK_TIMEOUT_MS = 5000;

/** What the questionnaire calls each age group. It has its own questions for people aged 16 and 17. */
const AGE_CHECK = { SIXTEEN_OR_SEVENTEEN: '1', ADULT: '2' };

/**
 * There are two ways to get to `/equality`:
 * - From the page before it. The user is sent to the questionnaire, or straight to the next page if they can't use it.
 * - From the questionnaire, once they finish it or say they don't want to answer. The address is then `/equality?finished`,
 *   and they are sent to the next page.
 *
 * Someone who comes back without finishing, such as with the browser's Back button, is sent to the questionnaire again the
 * next time they continue. The ID stays the same, so they never have two questionnaires.
 */
export class EqualityController extends PageController<CicAnswers> {
  public async get(req: AppRequest, res: Response): Promise<void> {
    const { path } = this.page;
    const state = getJourneyState(req.session, this.journey);
    const redirect = getRedirect(this.journey, state, path);
    if (redirect) {
      return res.redirect(redirect);
    }

    if (FINISHED in req.query) {
      state.rawInput[path] = { [FINISHED]: true };
    }

    let questionnaire: string | undefined;
    if (!state.rawInput[path]?.[FINISHED] && (await isQuestionnaireAvailable())) {
      questionnaire = this.startQuestionnaire(req, res, state);
    }

    // This page is complete as soon as the user has opened it, so the questionnaire can't stop them submitting. The ID is
    // saved in CCD when they do.
    if (!state.accepted[path]) {
      state.accepted = acceptAnswers(this.journey, state.accepted, path, {});
    }

    await saveSession(req);
    res.redirect(questionnaire ?? getNextPage(this.journey, state, path) ?? this.journey.checkYourAnswers.path);
  }

  /** Nothing links here with a form. If something is submitted anyway, it is ignored. */
  public async post(req: AppRequest, res: Response): Promise<void> {
    return this.get(req, res);
  }

  /**
   * Gives the user an ID for the questionnaire, unless they have one already. Returns the address of the questionnaire, or
   * undefined if they are too young for it.
   */
  private startQuestionnaire(req: AppRequest, res: Response, state: JourneyState<CicAnswers>): string | undefined {
    const { subjectDateOfBirth, subjectEmailAddress, pcqId = uuidv4() } = mergePages(state.accepted);
    const ageCheck = getAgeCheck(subjectDateOfBirth);
    if (!ageCheck) {
      return undefined;
    }

    state.accepted = acceptAnswers(this.journey, state.accepted, this.page.path, { pcqId });

    const parameters = {
      actor: 'APPLICANT',
      serviceId: 'SpecialTribunals_CIC',
      ccdCaseId: `${state.caseId}`,
      pcqId,
      partyId: `${subjectEmailAddress}`,
      language: getChosenLanguage(req),
      returnUrl: `${getOrigin(res)}${this.page.path}?${FINISHED}`,
      ageCheck,
    };
    // The questionnaire makes this token again from the parameters it receives, so they have to be in the same order.
    const token = createToken(parameters, config.get('services.equalityAndDiversity.tokenKey'));
    const query = new URLSearchParams({ ...parameters, token });

    const url = config.get('services.equalityAndDiversity.url');
    const path = config.get('services.equalityAndDiversity.path');
    return `${url}${path}?${query}`;
  }
}

/** Whether the questionnaire is switched on, and running. */
const isQuestionnaireAvailable = async (): Promise<boolean> => {
  if (String(config.get('services.equalityAndDiversity.enabled')) !== 'true') {
    return false;
  }
  try {
    const url = `${config.get('services.equalityAndDiversity.url')}/health`;
    const response = await axios.get(url, { timeout: HEALTH_CHECK_TIMEOUT_MS });
    return response.data?.status === 'UP';
  } catch (error) {
    return false;
  }
};

/** The user's age group, or undefined if they are under 16. */
const getAgeCheck = (dateOfBirth?: CaseDate): string | undefined => {
  if (!dateOfBirth) {
    return undefined;
  }
  const getBirthday = (age: number) =>
    new Date(Number(dateOfBirth.year) + age, Number(dateOfBirth.month) - 1, Number(dateOfBirth.day));

  const now = new Date();
  if (now >= getBirthday(18)) {
    return AGE_CHECK.ADULT;
  }
  return now >= getBirthday(16) ? AGE_CHECK.SIXTEEN_OR_SEVENTEEN : undefined;
};

/** The start of this app's address. The questionnaire adds `https://` if there is no protocol. */
const getOrigin = (res: Response): string =>
  process.env.NODE_ENV === 'development' ? `http://${res.locals.host}:${config.get('port')}` : res.locals.host;
