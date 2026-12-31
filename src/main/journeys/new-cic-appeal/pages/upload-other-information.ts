import { z } from 'zod';

import { ErrorCode } from '../../../journey/error-codes';
import { optionalPlainText } from '../../../journey/schemas';
import {
  UploadPage,
  UploadedDocument,
  defineUploadPage,
  optionalDocumentsSchema,
} from '../../../journey/uploads/upload-page';

export interface UploadOtherInformationAnswers {
  otherInfoDocuments: UploadedDocument[];
  additionalInformation: string;
}

/** Anything else that the user wants the tribunal to see. All of it is optional. */
export const UPLOAD_OTHER_INFORMATION: UploadPage<UploadOtherInformationAnswers> = defineUploadPage({
  path: '/upload-other-information',
  // Shows examples of what to upload.
  template: 'new-cic-appeal/pages/upload-other-information',
  upload: {
    question: 'otherInfoDocuments',
    fileTypes: ['doc', 'docx', 'pdf', 'png', 'xls', 'xlsx', 'jpg', 'txt', 'rtf', 'mp4', 'mp3'],
    maxFiles: 20,
    maxFileSize: 100,
    description: {
      name: 'documentRelevance',
      schema: optionalPlainText,
      field: { type: 'text', label: l => l.documentRelevanceLabel, hint: l => l.documentRelevanceHint },
    },
  },
  schema: z.object({ otherInfoDocuments: optionalDocumentsSchema, additionalInformation: optionalPlainText }),
  fields: {
    otherInfoDocuments: { type: 'upload', label: l => l.fileLabel },
    additionalInformation: {
      type: 'textarea',
      label: l => l.additionalInformationLabel,
      hint: l => l.additionalInformationHint,
    },
  },
  text: {
    en: {
      title: 'Add information to an appeal',
      documentsTitle: 'Additional documents',
      paragraphs: [
        'You may want to submit other documents, files or evidence that provides the Tribunal with more information about your appeal.',
        'This will depend on the nature of your appeal, application or claim. Specific examples can be found in your completed tribunal form.',
        'These may include:',
      ],
      examples: [
        'copies of any relevant correspondence or documentation',
        'audio or video recordings',
        'written statements',
        'related reports',
      ],
      whyRelevant:
        'For each piece of additional information or evidence you are submitting, please state why it is relevant to your appeal.',
      requirementsLabel: 'File uploads requirements',
      requirements: [
        'File formats: MS Word, MS Excel, PDF, JPG, PNG, TXT, RTF, MP4, MP3',
        'File size per document: up to 100 megabytes (MB)',
        'File size per multimedia file: 100 megabytes (MB)',
        'Files cannot be password protected',
        'Only a maximum of 20 files can be uploaded on this page',
      ],
      requirementsWarning: 'You can’t upload executable (.exe), .zip or other archive files due to virus risks.',
      fileLabel: 'Upload a file',
      documentRelevanceLabel: 'Document relevance',
      documentRelevanceHint: 'Please explain why you feel this document is relevant to your appeal',
      uploadGuidance: 'Once you have selected the file click "Upload file" to upload it.',
      uploadButton: 'Upload file',
      additionalInformationLabel: 'Additional information',
      additionalInformationHint:
        "Please provide any additional relevant information that you would like to add to this appeal. Don't include personal financial information, such as your bank details.",
      errors: {
        otherInfoDocuments: {
          [ErrorCode.NO_FILE_CHOSEN]: 'Choose a file to upload',
          [ErrorCode.FILE_TOO_BIG]:
            'File size exceeds the maximum permitted value. Upload a file that is less than 100 MB',
          [ErrorCode.WRONG_FILE_TYPE]:
            'This service only accepts files in the formats - MS Word, MS Excel, PDF, JPG, PNG, TXT, RTF, MP4, MP3',
          [ErrorCode.TOO_MANY_FILES]: 'You can upload 20 files only. Delete one of the uploaded files and retry',
          [ErrorCode.UPLOAD_FAILED]: 'Document upload or deletion has failed. Try again',
        },
        documentRelevance: {
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Document relevance must not include a link',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Document relevance must not include HTML',
        },
        additionalInformation: {
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Additional information must not include a link',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Additional information must not include HTML',
        },
      },
    },
    cy: {
      title: 'Ychwanegu gwybodaeth i apêl',
      documentsTitle: 'Dogfennau ychwanegol',
      paragraphs: [
        'Efallai y byddwch eisiau cyflwyno dogfennau, ffeiliau neu dystiolaeth arall sy’n rhoi mwy o wybodaeth i’r Tribiwnlys am eich apêl.',
        'Bydd hyn yn dibynnu ar natur eich apêl, cais neu hawliad. Gellir dod o hyd i enghreifftiau penodol yn y ffurflen tribiwnlys rydych wedi’i llenwi.',
        "Gallai'r rhain gynnwys:",
      ],
      examples: [
        'copïau o unrhyw ohebiaeth neu ddogfennau perthnasol',
        'recordiadau sain neu fideo',
        'datganiadau ysgrifenedig',
        'adroddiadau perthnasol',
      ],
      whyRelevant:
        'Ar gyfer pob darn o wybodaeth neu dystiolaeth ychwanegol rydych yn ei chyflwyno, nodwch pam ei bod yn berthnasol i’ch apêl.',
      requirementsLabel: 'Gofynion uwchlwytho ffeiliau',
      requirements: [
        'Fformatau ffeiliau: MS Word, MS Excel, PDF, JPG, GIF, PNG, TXT, RTF, MP4, MP3',
        'Maint ffeil pob dogfen: hyd at 100 megabeit (MB)',
        'Maint pob ffeil amlgyfrwng: 100 megabeit (MB)',
        'Ni ellir llwytho ffeiliau sydd wedi’u diogelu â chyfrinair',
      ],
      requirementsWarning:
        'Ni allwch lwytho ffeiliau gweithredu (.exe), ffeiliau zip neu ffeiliau eraill oherwydd y risg o firws.',
      fileLabel: 'Llwythwch ffeil i fyny',
      documentRelevanceLabel: 'Perthnasedd dogfennau',
      documentRelevanceHint: 'Eglurwch pam eich bod yn teimlo bod y ddogfen hon yn berthnasol i’ch apêl',
      uploadGuidance: 'Unwaith y byddwch wedi dewis y ffeil, cliciwch ar "Llwytho ffeil" i’w llwytho.',
      uploadButton: 'Llwytho ffeil',
      additionalInformationLabel: 'Gwybodaeth ychwanegol',
      additionalInformationHint:
        'Darparwch unrhyw wybodaeth berthnasol ychwanegol yr hoffech ei hychwanegu at yr apêl hon. Peidiwch â chynnwys unrhyw wybodaeth ariannol bersonol, megis eich manylion banc.',
      errors: {
        otherInfoDocuments: {
          [ErrorCode.NO_FILE_CHOSEN]: 'Dewiswch ffeil i’w llwytho',
          [ErrorCode.FILE_TOO_BIG]:
            'Mae’r ffeil yn fwy na’r maint mwyaf a ganiateir. Llwythwch ffeil sy’n llai na 100 MB',
          [ErrorCode.WRONG_FILE_TYPE]:
            'Dim ond ffeiliau yn y fformatau canlynol y gall y gwasanaeth hwn dderbyn - MS Word, MS Excel, PDF, JPG, PNG, TXT, RTF, MP4, MP3',
          [ErrorCode.TOO_MANY_FILES]:
            'Gallwch lwytho hyd at 20 ffeil yn unig. Dylech ddileu un o’r ffeiliau a lwythwyd a rhoi cynnig arall arni',
          [ErrorCode.UPLOAD_FAILED]: 'Mae llwytho neu ddileu ffeil wedi methu. Rhowch gynnig arall arni',
        },
        documentRelevance: {
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Ni ddylai perthnasedd dogfen gynnwys dolen',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Ni ddylai perthnasedd dogfen gynnwys HTML',
        },
        additionalInformation: {
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Ni ddylai’r wybodaeth ychwanegol gynnwys dolen',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Ni ddylai’r wybodaeth ychwanegol gynnwys HTML',
        },
      },
    },
  },
});
