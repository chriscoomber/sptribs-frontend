import { z } from 'zod';

import { ErrorCode } from '../../../journey/error-codes';
import {
  UploadPage,
  UploadedDocument,
  defineUploadPage,
  requiredDocumentsSchema,
} from '../../../journey/uploads/upload-page';

export interface UploadSupportingDocumentsAnswers {
  supportingDocuments: UploadedDocument[];
}

/** At least CICA's review decision letter. */
export const UPLOAD_SUPPORTING_DOCUMENTS: UploadPage<UploadSupportingDocumentsAnswers> = defineUploadPage({
  path: '/upload-supporting-documents',
  upload: {
    question: 'supportingDocuments',
    fileTypes: ['doc', 'docx', 'pdf', 'png', 'xls', 'xlsx', 'jpg', 'txt', 'rtf'],
    maxFiles: 5,
    maxFileSize: 100,
  },
  schema: z.object({ supportingDocuments: requiredDocumentsSchema }),
  fields: { supportingDocuments: { type: 'upload', label: l => l.fileLabel } },
  text: {
    en: {
      title: 'Upload supporting documents',
      paragraphs: ["You must send a copy of the Authority's Review decision letter with the completed tribunal form."],
      requirementsLabel: 'File uploads requirements',
      requirements: [
        'File formats: MS Word, MS Excel, PDF, JPG, PNG, TXT, RTF',
        'File size per document: up to 100 megabytes (MB)',
        'Files cannot be password protected',
        'Only a maximum of 5 files can be uploaded on this page',
      ],
      requirementsWarning: 'You can’t upload executable (.exe), .zip or other archive files due to virus risks.',
      fileLabel: 'Upload a file',
      uploadGuidance: 'Once you have selected the file click "Upload file" to upload it.',
      uploadButton: 'Upload file',
      errors: {
        supportingDocuments: {
          [ErrorCode.REQUIRED]: 'You must upload supporting documentation before you can proceed further',
          [ErrorCode.NO_FILE_CHOSEN]: 'Choose a file to upload',
          [ErrorCode.FILE_TOO_BIG]:
            'File size exceeds the maximum permitted value. Upload a file that is less than 100 MB',
          [ErrorCode.WRONG_FILE_TYPE]:
            'This service only accepts files in the formats - MS Word, MS Excel, PDF, JPG, PNG, TXT, RTF',
          [ErrorCode.TOO_MANY_FILES]: 'You can upload 5 files only. Delete one of the uploaded files and retry',
          [ErrorCode.UPLOAD_FAILED]: 'Document upload or deletion has failed. Try again',
        },
      },
    },
    cy: {
      title: 'Llwytho dogfennau ategol',
      paragraphs: [
        'Mae’n rhaid i chi anfon copi o lythyr penderfyniad adolygiad yr Awdurdod gyda ffurflen y tribiwnlys wedi’i llenwi.',
      ],
      requirementsLabel: 'Gofynion uwchlwytho ffeiliau',
      requirements: [
        'Fformatau ffeiliau: MS Word, MS Excel, PDF, JPG, GIF, PNG, TXT, RTF',
        'Maint ffeil pob dogfen: hyd at 100 megabeit (MB)',
        'Ni ellir llwytho ffeiliau sydd wedi’u diogelu â chyfrinair',
      ],
      requirementsWarning:
        'Ni allwch lwytho ffeiliau gweithredu (.exe), ffeiliau .zip neu ffeiliau eraill oherwydd y risg o firws.',
      fileLabel: 'Llwythwch ffeil i fyny',
      uploadGuidance: 'Unwaith y byddwch wedi dewis y ffeil, cliciwch ar "Llwytho ffeil" i’w llwytho.',
      uploadButton: 'Llwytho ffeil',
      errors: {
        supportingDocuments: {
          [ErrorCode.REQUIRED]: "Mae'n rhaid i chi lwytho dogfennau ategol cyn y gallwch symud ymlaen",
          [ErrorCode.NO_FILE_CHOSEN]: 'Dewiswch ffeil i’w llwytho',
          [ErrorCode.FILE_TOO_BIG]:
            'Mae’r ffeil yn fwy na’r maint mwyaf a ganiateir. Llwythwch ffeil sy’n llai na 100 MB',
          [ErrorCode.WRONG_FILE_TYPE]:
            'Dim ond ffeiliau yn y fformatau canlynol y gall y gwasanaeth hwn dderbyn - MS Word, MS Excel, PDF, JPG, PNG, TXT, RTF',
          [ErrorCode.TOO_MANY_FILES]:
            'Gallwch lwytho hyd at 5 ffeil yn unig. Dylech ddileu un o’r ffeiliau a lwythwyd a rhoi cynnig arall arni',
          [ErrorCode.UPLOAD_FAILED]: 'Mae llwytho neu ddileu ffeil wedi methu. Rhowch gynnig arall arni',
        },
      },
    },
  },
});
