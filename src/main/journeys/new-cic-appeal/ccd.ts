/**
 * How a new CIC appeal is saved in CCD. The case type, events and fields are defined in sptribs-case-api.
 */
import config from 'config';

import { CITIZEN_CIC_CREATE_CASE, CITIZEN_CIC_SUBMIT_CASE, CITIZEN_CIC_UPDATE_CASE } from '../../app/case/definition';
import { CcdDetails, toCcdDate } from '../../journey/ccd/ccd-details';

import type { CicAnswers } from './journey';

export const NEW_CIC_APPEAL_CCD = new CcdDetails<CicAnswers>({
  caseType: config.get('caseType'),
  events: { create: CITIZEN_CIC_CREATE_CASE, update: CITIZEN_CIC_UPDATE_CASE, submit: CITIZEN_CIC_SUBMIT_CASE },
  fields: {
    subjectFullName: 'dssCaseDataSubjectFullName',
    subjectDateOfBirth: date => ({ dssCaseDataSubjectDateOfBirth: toCcdDate(date) }),
    subjectEmailAddress: 'dssCaseDataSubjectEmailAddress',
    subjectContactNumber: 'dssCaseDataSubjectContactNumber',
    subjectAgreeContact: 'dssCaseDataSubjectAgreeContact',

    representation: 'dssCaseDataRepresentation',
    representationQualified: 'dssCaseDataRepresentationQualified',
    representativeFullName: 'dssCaseDataRepresentativeFullName',
    representativeOrganisationName: 'dssCaseDataRepresentativeOrganisationName',
    representativeContactNumber: 'dssCaseDataRepresentativeContactNumber',
    representativeEmailAddress: 'dssCaseDataRepresentativeEmailAddress',

    cicaReferenceNumber: cicaReferenceNumber => ({ editCicaCaseDetails: { cicaReferenceNumber } }),
    initialCicaDecisionDate: date => ({ cicCaseInitialCicaDecisionDate: toCcdDate(date) }),
  },
});
