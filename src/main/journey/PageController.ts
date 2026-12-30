import autobind from 'autobind-decorator';
import { Response } from 'express';
import { pick } from 'lodash';

import { AppRequest } from '../app/controller/AppRequest';
import { FormContent } from '../app/form/Form';
import { getPreferredLanguage } from '../modules/i18n';
import { generatePageContent } from '../steps/common/common.content';
import { updateQuery } from '../steps/url-utils';

import { getCcdClient } from './ccd/CcdClient';
import { toBlankCcdData, toCcdData } from './ccd/ccd-details';
import { readForm, validate } from './form';
import { Journey } from './journey';
import { Page, PageUrl, QuestionPage, isQuestionPage } from './page';
import { acceptAnswers, getNextPage, getNextPageAfterChange, getRedirect, getRoute } from './route';
import { AcceptedAnswers, JourneyState, getJourneyState } from './state';

/** In the query string while the user is changing an answer from check your answers. */
const CHANGING_ANSWER = 'check-answers';

/** Shows one page of a journey, and deals with what the user submits on it. */
@autobind
export class PageController {
  constructor(
    protected readonly journey: Journey,
    protected readonly page: Page
  ) {}

  public async get(req: AppRequest, res: Response): Promise<void> {
    const state = getJourneyState(req.session, this.journey);
    const redirect = getRedirect(this.journey, state, this.page.url);
    if (redirect) {
      return res.redirect(redirect);
    }

    this.render(req, res, state);
  }

  public async post(req: AppRequest, res: Response): Promise<void> {
    const state = getJourneyState(req.session, this.journey);
    const redirect = getRedirect(this.journey, state, this.page.url);
    if (redirect) {
      return res.redirect(redirect);
    }

    if (isQuestionPage(this.page)) {
      await this.saveAnswers(req, state, this.page);
    }

    await saveSession(req);
    res.redirect(this.getUrlAfterPost(req, state));
  }

  protected render(req: AppRequest, res: Response, state: JourneyState): void {
    const { url, text, template } = this.page;
    const language = getPreferredLanguage(req);
    const form: FormContent = {
      fields: isQuestionPage(this.page) ? this.page.fields : {},
      submit: { text: common => common.continue },
    };

    const errors = state.errors[url];
    delete state.errors[url];

    res.render(template ?? 'common/template', {
      ...generatePageContent({ language, pageContent: () => ({ ...text[language], form }) }),
      // The form templates fill in each question from `userCase`.
      userCase: state.typed[url] ?? state.accepted[url] ?? {},
      sessionErrors: errors,
      htmlLang: language,
      checkAnswers: CHANGING_ANSWER in req.query,
    });
  }

  /** Accepts valid answers. Otherwise, leaves errors to show, and any answer accepted earlier stays as it was. */
  private async saveAnswers(req: AppRequest, state: JourneyState, page: QuestionPage): Promise<void> {
    const typed = readForm(page, req.body as Record<string, unknown>);
    state.typed[page.url] = typed;

    const { answers, errors } = validate(page, typed);
    if (errors) {
      state.errors[page.url] = errors;
      return;
    }

    const { accepted, removed } = acceptAnswers(this.journey, state.accepted, page.url, answers);
    try {
      state.caseId = await this.saveToCcd(req, state.caseId, answers, accepted, removed);
    } catch (error) {
      req.locals.logger.error(`Error saving ${page.url}`, error);
      state.errors[page.url] = [{ propertyName: '*', errorType: 'errorSaving' }];
      return;
    }

    state.accepted = accepted;
    const route = getRoute(this.journey, accepted).map(({ url }) => url);
    state.typed = pick(state.typed, route);
    state.errors = pick(state.errors, route);
  }

  /** Returns the ID of the case, or undefined if it is too early in the journey to have one. */
  private async saveToCcd(
    req: AppRequest,
    caseId: string | undefined,
    answers: AcceptedAnswers,
    accepted: JourneyState['accepted'],
    removed: JourneyState['accepted']
  ): Promise<string | undefined> {
    const { ccd } = this.journey;
    const client = getCcdClient(req.session.user, req.locals.logger);

    if (caseId) {
      await client.updateCase(caseId, ccd.events.update, {
        ...toBlankCcdData(ccd, mergePages(removed)),
        ...toCcdData(ccd, answers),
      });
      return caseId;
    }

    if (accepted[ccd.createCaseAfter.url]) {
      return client.createCase(ccd.caseType, ccd.events.create, toCcdData(ccd, mergePages(accepted)));
    }
  }

  private getUrlAfterPost(req: AppRequest, state: JourneyState): string {
    const isChanging = CHANGING_ANSWER in req.query;
    const { pages } = this.journey;
    const checkYourAnswers = pages[pages.length - 1].page.url;

    let url: PageUrl;
    if (state.errors[this.page.url]) {
      url = this.page.url;
    } else if (isChanging) {
      url = getNextPageAfterChange(this.journey, state);
    } else {
      url = getNextPage(this.journey, state, this.page.url) ?? this.page.url;
    }

    const keepChanging = isChanging && url !== checkYourAnswers;
    // The empty fragment stops the browser carrying over the one from this page, such as a link to an error.
    return `${keepChanging ? updateQuery(url, query => query.set(CHANGING_ANSWER, '')) : url}#`;
  }
}

const mergePages = (byPage: JourneyState['accepted']): AcceptedAnswers => Object.assign({}, ...Object.values(byPage));

/** The next page must not be requested until the session is saved, or it could be shown with the old answers. */
const saveSession = (req: AppRequest): Promise<void> =>
  new Promise((resolve, reject) => req.session.save(error => (error ? reject(error) : resolve())));
