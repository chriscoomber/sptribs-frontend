/**
 * Handles requests for the pages of a journey.
 */
import { Response } from 'express';
import { get, isEmpty, pick, union } from 'lodash';

import { AppRequest } from '../app/controller/AppRequest';
import { PageContent } from '../app/controller/GetController';
import { FormContent, FormError } from '../app/form/Form';
import { getPreferredLanguage } from '../modules/i18n';
import { Language, generatePageContent } from '../steps/common/common.content';
import { updateQuery } from '../steps/url-utils';

import { getCcdClient } from './ccd/CcdClient';
import { readForm, validate } from './form';
import { Journey } from './journey';
import { ControllerClass, Page, PagePath, QuestionPage, isQuestionPage } from './page';
import { acceptAnswers, getNextPage, getNextPageAfterChange, getRedirect, getRoute } from './route';
import { AcceptedAnswers, JourneyState, RawInput, getJourneyState, mergePages } from './state';

/** In the query string while the user is changing an answer from check your answers. */
export const CHANGING_ANSWER = 'check-answers';

/** Used in place of a question's name for an error that isn't about one question. */
export const WHOLE_PAGE = '*';

/**
 * Shows one page of a journey, and deals with what the user submits on it.
 *
 * This is all that most pages need. A page that does more can have its own controller, which extends this one. It can
 * change what happens when the user submits, by replacing `handleForm`, and what the template is given, by replacing
 * `getTemplateData`.
 */
export class PageController<Answers> {
  constructor(
    protected readonly journey: Journey<Answers>,
    protected readonly page: Page<Answers>
  ) {}

  /** Shows the page, unless the user has to be somewhere else in the journey. */
  public async get(req: AppRequest, res: Response): Promise<void> {
    const state = getJourneyState(req.session, this.journey);
    const redirect = getRedirect(this.journey, state, this.page.path);
    if (redirect) {
      return res.redirect(redirect);
    }

    this.render(req, res, state);
  }

  /** Saves the answers and goes to the next page, or back to this one if there are errors to show. */
  public async post(req: AppRequest, res: Response): Promise<void> {
    const state = getJourneyState(req.session, this.journey);
    const redirect = getRedirect(this.journey, state, this.page.path);
    if (redirect) {
      return res.redirect(redirect);
    }

    const isFinished = await this.handleForm(req, state);
    await saveSession(req);
    res.redirect(this.getUrlAfterPost(req, state, isFinished));
  }

  /**
   * Does what the user asked for by submitting this page, which is usually to save their answers. If anything is wrong, it
   * leaves errors in `state`, to show when the page opens again.
   *
   * Returns true if the user can go on to the next page, or false if they stay on this one.
   */
  protected async handleForm(req: AppRequest, state: JourneyState<Answers>): Promise<boolean> {
    if (isQuestionPage(this.page)) {
      return this.saveAnswers(
        req,
        state,
        this.page,
        readForm<Partial<Answers>>(this.page, req.body as Record<string, unknown>)
      );
    }
    return true;
  }

  /** Anything that this page's template needs, on top of what `render` always gives it. */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- for controllers that replace this
  protected getTemplateData(_state: JourneyState<Answers>, _language: Language): Record<string, unknown> {
    return {};
  }

  /**
   * Shows the page with the user's answers filled in, and any errors from the last time they submitted it.
   *
   * The template is given the page's text in the user's language, on top of the wording that all pages share, and:
   * - `serviceName`: the journey's, in the user's language
   * - `form`: the questions and the continue button
   * - `answers`: what to fill in for each question
   * - `sessionErrors`: the errors, and `errors`: the wording for them
   * - whatever `getTemplateData` returns
   */
  protected render(req: AppRequest, res: Response, state: JourneyState<Answers>): void {
    const { path, text, template } = this.page;
    const language = getPreferredLanguage(req);
    const serviceName = this.journey.serviceName[language];
    const form: FormContent = {
      fields: isQuestionPage(this.page) ? this.page.fields : {},
      submit: { text: common => common.continue },
    };
    const content = generatePageContent({ language, pageContent: () => ({ ...text[language], serviceName, form }) });

    // Errors are only shown once.
    const errors = state.errors[path] ?? [];
    delete state.errors[path];

    res.render(template, {
      ...content,
      answers: state.rawInput[path] ?? state.accepted[path] ?? {},
      sessionErrors: errors,
      errors: getErrorWording(content, errors),
      htmlLang: language,
      checkAnswers: CHANGING_ANSWER in req.query,
      ...this.getTemplateData(state, language),
    });
  }

  /**
   * Accepts valid answers, and saves them in CCD. Otherwise, leaves errors to show, and any answer accepted earlier stays as
   * it was. Returns whether the answers were saved.
   */
  protected async saveAnswers(
    req: AppRequest,
    state: JourneyState<Answers>,
    page: QuestionPage<Partial<Answers>, ControllerClass<Answers>>,
    rawInput: RawInput
  ): Promise<boolean> {
    state.rawInput[page.path] = rawInput;

    const result = validate(page, rawInput);
    if ('errors' in result) {
      state.errors[page.path] = result.errors;
      return false;
    }

    const accepted = acceptAnswers(this.journey, state.accepted, page.path, result.answers);
    try {
      state.caseId = await this.saveToCcd(req, state, accepted);
    } catch (error) {
      req.locals.logger.error(`Error saving ${page.path}`, error);
      state.errors[page.path] = [{ propertyName: WHOLE_PAGE, errorType: 'errorSaving' }];
      return false;
    }

    state.accepted = accepted;
    const route = getRoute(this.journey, accepted).map(({ path }) => path);
    state.rawInput = pick(state.rawInput, route);
    state.errors = pick(state.errors, route);
    return true;
  }

  /**
   * Creates the case, or updates it if there is one already. An update isn't sent if nothing has changed.
   *
   * Returns the ID of the case, or undefined if it is too early in the journey to have one.
   */
  private async saveToCcd(
    req: AppRequest,
    state: JourneyState<Answers>,
    newAccepted: AcceptedAnswers<Answers>
  ): Promise<string | undefined> {
    const { ccd, createCaseAfter } = this.journey;
    const client = getCcdClient(req.session.user, req.locals.logger);
    const answers = mergePages(newAccepted);

    if (state.caseId) {
      const update = ccd.toCcdUpdate(mergePages(state.accepted), answers);
      if (!isEmpty(update)) {
        state.sentCcdFields = union(state.sentCcdFields, Object.keys(update));
        await client.updateCase(state.caseId, ccd.events.update, update);
      }
      return state.caseId;
    }

    if (newAccepted[createCaseAfter.path]) {
      const data = ccd.toCcdData(answers);
      const caseId = await client.createCase(ccd.caseType, ccd.events.create, data);
      state.sentCcdFields = Object.keys(data);
      return caseId;
    }
  }

  /**
   * Where to send the user after they submit this page:
   * - the confirmation page, if they have just submitted the journey
   * - this page again, if there are errors to show, or they haven't finished with it
   * - check your answers, if they came from there to change an answer. If the change means that there are new questions,
   *   it's the first of those instead, and the query string records that they are still changing an answer.
   * - otherwise, the next page
   */
  private getUrlAfterPost(req: AppRequest, state: JourneyState<Answers>, isFinished: boolean): string {
    const isChanging = CHANGING_ANSWER in req.query;

    let path: PagePath;
    if (state.submitted) {
      path = this.journey.confirmation.path;
    } else if (!isFinished) {
      path = this.page.path;
    } else if (isChanging) {
      path = getNextPageAfterChange(this.journey, state);
    } else {
      path = getNextPage(this.journey, state, this.page.path) ?? this.page.path;
    }

    const keepChanging = isChanging && path !== this.journey.checkYourAnswers.path;
    // The empty fragment stops the browser carrying over the one from this page, such as a link to an error.
    return `${keepChanging ? updateQuery(path, query => query.set(CHANGING_ANSWER, '')) : path}#`;
  }
}

/**
 * The wording for each error, in the form that the templates expect: `errors[question][errorCode]`.
 *
 * It looks in the page's `errors` for that question, then in the rest of the page's text, then in the wording that all
 * pages share. `content` already has the last two combined.
 */
const getErrorWording = (content: PageContent, errors: FormError[]): Record<string, Record<string, unknown>> => {
  const wordingByQuestion: Record<string, Record<string, unknown>> = {};
  for (const { propertyName, errorType } of errors) {
    const wording = get(content.errors, [propertyName, errorType]) ?? content[errorType];
    if (!wording) {
      throw new Error(`There is no wording for the error "${errorType}" on the question "${propertyName}"`);
    }
    // A question can have several errors, so this adds to any that are already there.
    wordingByQuestion[propertyName] = { ...wordingByQuestion[propertyName], [errorType]: wording };
  }
  return wordingByQuestion;
};

/** The next page must not be requested until the session is saved, or it could be shown with the old answers. */
export const saveSession = (req: AppRequest): Promise<void> =>
  new Promise((resolve, reject) => req.session.save(error => (error ? reject(error) : resolve())));
