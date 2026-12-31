import { getFormattedDate } from '../../../app/case/answers/formatDate';
import { YesOrNo } from '../../../app/case/definition';
import {
  CheckYourAnswersPage,
  Row,
  Section,
  defineCheckYourAnswersPage,
} from '../../../journey/check-your-answers/check-your-answers-page';
import { UploadedDocument } from '../../../journey/uploads/upload-page';
import type { CicAnswers } from '../journey';

import { CICA_DECISION_DATE } from './cica-decision-date';
import { CICA_REFERENCE_NUMBER } from './cica-reference-number';
import { REPRESENTATION } from './representation';
import { REPRESENTATION_QUALIFIED } from './representation-qualified';
import { REPRESENTATIVE_DETAILS } from './representative-details';
import { SUBJECT_CONTACT_DETAILS } from './subject-contact-details';
import { SUBJECT_DETAILS } from './subject-details';
import { UPLOAD_APPEAL_FORM } from './upload-appeal-form';
import { UPLOAD_OTHER_INFORMATION } from './upload-other-information';
import { UPLOAD_SUPPORTING_DOCUMENTS } from './upload-supporting-documents';

export const CHECK_YOUR_ANSWERS: CheckYourAnswersPage<CicAnswers> = defineCheckYourAnswersPage({
  path: '/check-your-answers',
  text: {
    en: {
      title: 'Check your answers before submitting your tribunal form',
      change: 'change',
      submitTitle: 'Now submit your tribunal form',
      declaration:
        'By submitting this tribunal form you are confirming that, to the best of your knowledge, the details you are providing are correct.',
      continue: 'Accept and send',
      errorSubmitting:
        'An error has occurred, unable to submit your application. Try again later. If the problem persists, contact us.',
      yes: 'Yes',
      no: 'No',
      sections: {
        subject: 'Subject Details',
        representation: 'Representation',
        representative: "Representative's Details",
        cicaReferenceNumber: 'Criminal Injuries Compensation Authority Reference Number',
        cicaDecisionDate: 'Date of Criminal Injuries Compensation Authority initial review decision letter',
        tribunalForm: 'Appeal forms',
        supportingDocuments: 'Supporting documents',
        otherInformation: 'Additional information',
      },
      labels: {
        fullName: 'Full name',
        dateOfBirth: 'Date of birth',
        emailAddress: 'Email address',
        contactNumber: 'Contact number',
        representation: 'Is there a representative named on completed tribunal form?',
        representationQualified: 'Is the named representative legally qualified?',
        organisationName: 'Organisation or business name',
        cicaReferenceNumber: 'CICA reference number',
        cicaDecisionDate: 'Date of CICA initial review decision letter',
        tribunalForm: 'List of forms uploaded (Appeal form)',
        supportingDocuments: 'List of supporting documents uploaded',
        additionalInformation: 'Additional information',
        otherDocument: 'Additional document',
        documentRelevance: 'Document relevance',
      },
    },
    cy: {
      title: 'Gwiriwch eich atebion cyn cyflwyno eich ffurflen tribiwnlys',
      change: 'newid',
      submitTitle: 'Nawr cyflwynwch eich ffurflen tribiwnlys',
      declaration:
        "Trwy gyflwyno'r ffurflen dribiwnlys hon rydych yn cadarnhau, hyd eithaf eich gwybodaeth, fod y manylion a roddwch yn gywir.",
      continue: 'Derbyn ac anfon',
      errorSubmitting:
        'Mae gwall wedi digwydd, nid oes modd cyflwyno’ch cais. Rhowch gynnig arall arni yn hwyrach ymlaen. Os bydd y broblem yn parhau, cysylltwch â ni.',
      yes: 'Ydy',
      no: 'Nac ydy',
      sections: {
        subject: 'Manylion yr Unigolyn Perthnasol',
        representation: 'Cynrychiolaeth',
        representative: 'Manylion y cynrychiolydd',
        cicaReferenceNumber: 'Cyfeirnod Awdurdod Digolledu am Anafiadau Troseddol (CICA)',
        cicaDecisionDate: 'Dyddiad llythyr adolygiad cychwynnol o benderfyniad CICA',
        tribunalForm: 'Ffurflenni apelio',
        supportingDocuments: 'Dogfennau ategol',
        otherInformation: 'Gwybodaeth ychwanegol',
      },
      labels: {
        fullName: 'Enw llawn',
        dateOfBirth: 'Dyddiad geni',
        emailAddress: 'Cyfeiriad e-bost',
        contactNumber: 'Rhif cyswllt',
        representation: 'A oes cynrychiolydd wedi’i enwi ar y ffurflen tribiwnlys sydd wedi’i llenwi?',
        representationQualified: 'A yw’r cynrychiolydd a enwyd wedi cymhwyso yn y gyfraith?',
        organisationName: 'Enw’r sefydliad neu’r busnes',
        cicaReferenceNumber: 'Cyfeirnod CICA',
        cicaDecisionDate: 'Dyddiad llythyr adolygiad cychwynnol o benderfyniad CICA',
        tribunalForm: 'Rhestr o ffurflenni sydd wedi’u llwytho (Ffurflen apelio)',
        supportingDocuments: 'Rhestr o ddogfennau ategol sydd wedi’u llwytho',
        additionalInformation: 'Gwybodaeth ychwanegol',
        otherDocument: 'Dogfennau ychwanegol',
        documentRelevance: 'Perthnasedd dogfennau',
      },
    },
  },
  getSections: (answers: Partial<CicAnswers>, { sections, labels, yes, no }) => {
    const hasRepresentative = answers.representation === YesOrNo.YES;
    const showYesOrNo = (answer?: YesOrNo) => (answer === YesOrNo.YES ? yes : no);

    const subject: Section = {
      title: sections.subject,
      rows: [
        { label: labels.fullName, answer: answers.subjectFullName, changeOn: SUBJECT_DETAILS.path },
        {
          label: labels.dateOfBirth,
          // The month is in English on the Welsh page too, as it always has been. So is the one in the decision date.
          answer: getFormattedDate(answers.subjectDateOfBirth),
          changeOn: SUBJECT_DETAILS.path,
        },
        { label: labels.emailAddress, answer: answers.subjectEmailAddress, changeOn: SUBJECT_CONTACT_DETAILS.path },
        { label: labels.contactNumber, answer: answers.subjectContactNumber, changeOn: SUBJECT_CONTACT_DETAILS.path },
      ],
    };

    const representation: Section = {
      title: sections.representation,
      rows: [
        {
          label: labels.representation,
          answer: showYesOrNo(answers.representation),
          changeOn: REPRESENTATION.path,
        },
      ],
    };
    if (hasRepresentative) {
      representation.rows.push({
        label: labels.representationQualified,
        answer: showYesOrNo(answers.representationQualified),
        changeOn: REPRESENTATION_QUALIFIED.path,
      });
    }

    const representative: Section = {
      title: sections.representative,
      rows: [
        { label: labels.fullName, answer: answers.representativeFullName },
        { label: labels.organisationName, answer: answers.representativeOrganisationName },
        { label: labels.contactNumber, answer: answers.representativeContactNumber },
        { label: labels.emailAddress, answer: answers.representativeEmailAddress },
      ].map(row => ({ ...row, changeOn: REPRESENTATIVE_DETAILS.path })),
    };

    const cicaReferenceNumber: Section = {
      title: sections.cicaReferenceNumber,
      rows: [
        {
          label: labels.cicaReferenceNumber,
          answer: answers.cicaReferenceNumber,
          changeOn: CICA_REFERENCE_NUMBER.path,
        },
      ],
    };

    const cicaDecisionDate: Section = {
      title: sections.cicaDecisionDate,
      rows: [
        {
          label: labels.cicaDecisionDate,
          answer: getFormattedDate(answers.initialCicaDecisionDate),
          changeOn: CICA_DECISION_DATE.path,
        },
      ],
    };

    const tribunalForm: Section = {
      title: sections.tribunalForm,
      rows: [
        {
          label: labels.tribunalForm,
          answer: listNames(answers.tribunalFormDocuments),
          changeOn: UPLOAD_APPEAL_FORM.path,
        },
      ],
    };

    const supportingDocuments: Section = {
      title: sections.supportingDocuments,
      rows: [
        {
          label: labels.supportingDocuments,
          answer: listNames(answers.supportingDocuments),
          changeOn: UPLOAD_SUPPORTING_DOCUMENTS.path,
        },
      ],
    };

    // Each file has two rows: its name, then why it's relevant.
    const otherDocuments = (answers.otherInfoDocuments ?? []).flatMap((document): Row[] => [
      {
        label: labels.otherDocument,
        answer: document.name,
        changeOn: UPLOAD_OTHER_INFORMATION.path,
        joinToNext: true,
      },
      { label: labels.documentRelevance, answer: document.description },
    ]);
    const otherInformation: Section = {
      title: sections.otherInformation,
      rows: [
        {
          label: labels.additionalInformation,
          answer: answers.additionalInformation,
          changeOn: UPLOAD_OTHER_INFORMATION.path,
        },
        ...otherDocuments,
      ],
    };

    return [
      subject,
      representation,
      ...(hasRepresentative ? [representative] : []),
      cicaReferenceNumber,
      cicaDecisionDate,
      tribunalForm,
      supportingDocuments,
      otherInformation,
    ];
  },
});

const listNames = (documents: UploadedDocument[] = []): string => documents.map(({ name }) => name).join('\n');
