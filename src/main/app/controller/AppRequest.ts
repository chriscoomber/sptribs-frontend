import { Request } from 'express';
import { Session } from 'express-session';
import type { LoggerInstance } from 'winston';

import type { JourneyState } from '../../journey/state';
import { CaseApi } from '../case/CaseApi';
import { Case, CaseWithId } from '../case/case';
import { CaseDocumentManagementClient, DocumentManagementFile } from '../document/CaseDocumentManagementClient';
import { FormError } from '../form/Form';

export interface AppRequest<T = Partial<Case>> extends Request {
  session: AppSession;
  locals: {
    env: string;
    lang: string;
    logger: LoggerInstance;
    api: CaseApi;
    documentApi: CaseDocumentManagementClient;
  };
  body: T;
}

export interface AppSession extends Session {
  csrfSecret: string;
  rpeToken: any;
  caseDocuments: DocumentManagementFile[];
  supportingCaseDocuments: DocumentManagementFile[];
  otherCaseInformation: DocumentManagementFile[];
  user: UserDetails;
  idToken?: string;
  /**
   * What the user has entered in each journey, by the journey's name. This will replace `userCase` once the CIC appeal
   * moves to the code in `src/main/journey`.
   */
  journeys?: Record<string, JourneyState<unknown>>;
  /** The appeal the user is making. To be replaced by `journeys`. */
  userCase: CaseWithId;
  /** Set once `userCase` has been submitted, so that the next appeal starts afresh. */
  isAppealSubmitted?: boolean;
  /** The existing case the user looked up on the citizen dashboard. Never mixed with `userCase`. */
  dashboardCase?: DashboardCase;
  ccdReferenceForRetry?: string;
  validatedPostcode?: string;
  lang: string | undefined;
  errors: FormError[] | undefined;
  fileErrors: any[];
  returnUrl?: string;
  /**
   * Unordered list of pages that the user should visit before returning to check-your-answers page,
   * when in a ?check-answers flow.
   */
  pagesToVisitInCya?: string[];
}

export interface DashboardCase {
  /** The reference number the user entered. */
  ccdReferenceNumber: string;
  /** Only set once the case is found and the user is allowed to open it. */
  id?: string;
}

export interface UserDetails {
  accessToken: string;
  id: string;
  email: string;
  givenName: string;
  familyName: string;
  roles: string[];
}
