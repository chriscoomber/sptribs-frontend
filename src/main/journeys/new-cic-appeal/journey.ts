/**
 * A new appeal about criminal injuries compensation (CIC).
 *
 * The appeal is against a decision by the Criminal Injuries Compensation Authority (CICA). The person appealing is called
 * the subject. They may have someone to represent them.
 */
import { CaseDate } from '../../app/case/case';
import { YesOrNo } from '../../app/case/definition';
import { Journey, defineJourney } from '../../journey/journey';

import { NEW_CIC_APPEAL_CCD } from './ccd';
import { APPLICATION_SUBMITTED } from './pages/application-submitted';
import { CHECK_YOUR_ANSWERS } from './pages/check-your-answers';
import { CICA_DECISION_DATE } from './pages/cica-decision-date';
import { CICA_REFERENCE_NUMBER } from './pages/cica-reference-number';
import { REPRESENTATION } from './pages/representation';
import { REPRESENTATION_QUALIFIED } from './pages/representation-qualified';
import { REPRESENTATIVE_DETAILS } from './pages/representative-details';
import { SUBJECT_CONTACT_DETAILS } from './pages/subject-contact-details';
import { SUBJECT_DETAILS } from './pages/subject-details';

/** Every question in the journey, and the type of its answer once it has been validated. */
export interface CicAnswers {
  subjectFullName: string;
  subjectDateOfBirth: CaseDate;
  subjectEmailAddress: string;
  subjectContactNumber: string;
  /** Agrees to be contacted about the appeal. They can't continue without agreeing. */
  subjectAgreeContact: YesOrNo.YES;

  /** Whether there is a representative. The other questions about them are only asked if there is. */
  representation: YesOrNo;
  /** Whether the representative is legally qualified. */
  representationQualified?: YesOrNo;
  representativeFullName?: string;
  representativeOrganisationName?: string;
  representativeContactNumber?: string;
  representativeEmailAddress?: string;

  /** The reference number of the CICA decision that the appeal is against. */
  cicaReferenceNumber: string;
  /** The date on CICA's initial review decision letter. */
  initialCicaDecisionDate: CaseDate;
}

const hasRepresentative = (answers: Partial<CicAnswers>): boolean => answers.representation === YesOrNo.YES;

export const NEW_CIC_APPEAL: Journey<CicAnswers> = defineJourney({
  name: 'new-cic-appeal',
  serviceName: { en: 'Appeal to the First-tier Tribunal', cy: 'Apelio i’r Tribiwnlys Haen Gyntaf' },
  pages: [
    { page: SUBJECT_DETAILS },
    { page: SUBJECT_CONTACT_DETAILS },
    { page: REPRESENTATION },
    { page: REPRESENTATION_QUALIFIED, showWhen: hasRepresentative },
    { page: REPRESENTATIVE_DETAILS, showWhen: hasRepresentative },
    { page: CICA_REFERENCE_NUMBER },
    { page: CICA_DECISION_DATE },
    // The uploads and equality pages go here. They will be added in a later piece of work.
  ],
  checkYourAnswers: CHECK_YOUR_ANSWERS,
  confirmation: APPLICATION_SUBMITTED,
  createCaseAfter: SUBJECT_CONTACT_DETAILS,
  ccd: NEW_CIC_APPEAL_CCD,
});
