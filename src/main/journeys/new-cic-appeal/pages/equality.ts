import { z } from 'zod';

import { QuestionPage, defineQuestionPage } from '../../../journey/page';
import { EqualityController } from '../EqualityController';

export interface EqualityAnswers {
  pcqId?: string;
}

/**
 * Sends the user to the equality questionnaire, which is another service. Users never see this page itself, because
 * `EqualityController` always sends them somewhere else.
 */
export const EQUALITY: QuestionPage<EqualityAnswers, typeof EqualityController> = defineQuestionPage({
  path: '/equality',
  controller: EqualityController,
  schema: z.object({ pcqId: z.string().optional() }),
  fields: { pcqId: { type: 'hidden' } },
  text: { en: { title: '', errors: { pcqId: {} } }, cy: { title: '', errors: { pcqId: {} } } },
});
