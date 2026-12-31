/**
 * How a new CIC appeal is saved in CCD. The case type, events and fields are defined in sptribs-case-api.
 */
import config from 'config';

import {
  CITIZEN_CIC_CREATE_CASE,
  CITIZEN_CIC_SUBMIT_CASE,
  CITIZEN_CIC_UPDATE_CASE,
  LanguagePreference,
} from '../../app/case/definition';
import { CcdDetails, toCcdDate } from '../../journey/ccd/ccd-details';
import { UploadedDocument, toCcdDocument } from '../../journey/uploads/upload-page';

import type { CicAnswers } from './journey';

/** Converts files to a list of `CitizenCICDocument`, which is what sptribs-case-api calls them. */
const toCicDocuments = (documents: UploadedDocument[]) =>
  documents.map(document => ({
    id: document.id,
    value: { documentLink: toCcdDocument(document), comment: document.description || null },
  }));

export const NEW_CIC_APPEAL_CCD = new CcdDetails<CicAnswers>({
  caseType: config.get('caseType'),
  jurisdiction: config.get('jurisdiction'),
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

    tribunalFormDocuments: documents => ({ dssCaseDataTribunalFormDocuments: toCicDocuments(documents) }),
    supportingDocuments: documents => ({ dssCaseDataSupportingDocuments: toCicDocuments(documents) }),
    otherInfoDocuments: documents => ({ dssCaseDataOtherInfoDocuments: toCicDocuments(documents) }),
    additionalInformation: 'dssCaseDataAdditionalInformation',

    pcqId: 'dssCaseDataPcqId',
  },
  // The language for emails about the appeal. It is the one the user has chosen for the service, or English if they haven't
  // chosen. Once there is a page that asks for this, it will be an answer like any other, and go in `fields`.
  extraFieldsOnSubmit: session => ({
    dssCaseDataLanguagePreference: session.lang === 'cy' ? LanguagePreference.WELSH : LanguagePreference.ENGLISH,
  }),
});
