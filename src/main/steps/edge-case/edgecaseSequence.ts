import { Step } from '../constants';
import {
  APPLICATION_SUBMITTED,
  CHECK_YOUR_ANSWERS,
  CICA_DECISION_DATE,
  CICA_REFERENCE_NUMBER,
  COOKIES,
  EQUALITY,
  REPRESENTATION,
  REPRESENTATION_QUALIFIED,
  REPRESENTATIVES_DETAILS,
  SUBJECT_CONTACT_DETAILS,
  SUBJECT_DETAILS,
  UPLOAD_APPEAL_FORM,
  UPLOAD_OTHER_INFORMATION,
  UPLOAD_SUPPORTING_DOCUMENTS,
} from '../urls';

export const edgecaseSequence: Step[] = [
  {
    url: SUBJECT_DETAILS,
    getNextStep: () => SUBJECT_CONTACT_DETAILS,
  },
  {
    url: SUBJECT_CONTACT_DETAILS,
    getNextStep: () => REPRESENTATION,
  },
  {
    url: REPRESENTATION,
    getNextStep: () => REPRESENTATION_QUALIFIED,
  },
  {
    url: REPRESENTATION_QUALIFIED,
    getNextStep: () => REPRESENTATIVES_DETAILS,
  },
  {
    url: REPRESENTATIVES_DETAILS,
    getNextStep: () => CICA_REFERENCE_NUMBER,
  },
  {
    url: CICA_REFERENCE_NUMBER,
    getNextStep: () => CICA_DECISION_DATE,
  },
  {
    url: CICA_DECISION_DATE,
    getNextStep: () => UPLOAD_APPEAL_FORM,
  },
  {
    url: UPLOAD_APPEAL_FORM,
    getNextStep: () => UPLOAD_SUPPORTING_DOCUMENTS,
  },
  {
    url: UPLOAD_SUPPORTING_DOCUMENTS,
    getNextStep: () => UPLOAD_OTHER_INFORMATION,
  },
  {
    url: UPLOAD_OTHER_INFORMATION,
    getNextStep: () => EQUALITY,
  },
  {
    url: EQUALITY,
    getNextStep: () => CHECK_YOUR_ANSWERS,
  },
  {
    url: CHECK_YOUR_ANSWERS,
    getNextStep: () => APPLICATION_SUBMITTED,
  },
  {
    url: APPLICATION_SUBMITTED,
    getNextStep: () => SUBJECT_DETAILS,
  },
  {
    url: COOKIES,
    getNextStep: () => SUBJECT_DETAILS,
  },
];
