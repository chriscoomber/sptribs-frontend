import { CaseWithId } from '../app/case/case';

import { PageLink } from './urls';

export interface Step {
  url: string;
  getNextStep: (data: Partial<CaseWithId>) => PageLink;
}
