import { z } from 'zod';

import { ErrorCode } from '../../../main/journey/error-codes';
import { optionalPlainText } from '../../../main/journey/schemas';
import {
  UploadPage,
  UploadedDocument,
  defineUploadPage,
  optionalDocumentsSchema,
} from '../../../main/journey/uploads/upload-page';

export interface PhotosAnswers {
  photos: UploadedDocument[];
}

/** A page where users upload files. `defineUploadPage` gives it a controller that deals with the files. */
export const PHOTOS: UploadPage<PhotosAnswers> = defineUploadPage({
  path: '/parking-appeal/photos',
  upload: {
    question: 'photos',
    fileTypes: ['jpg', 'png'],
    maxFiles: 2,
    maxFileSize: 1,
    // Asked about each photo as it is uploaded. Leave this out if there is nothing to ask.
    description: {
      name: 'whatPhotoShows',
      schema: optionalPlainText,
      field: { type: 'text', label: l => l.whatPhotoShowsLabel },
    },
  },
  // If the user must upload at least one, use `requiredDocumentsSchema`, and add wording for `ErrorCode.REQUIRED`.
  schema: z.object({ photos: optionalDocumentsSchema }),
  fields: { photos: { type: 'upload', label: l => l.photosLabel } },
  text: {
    en: {
      title: 'Photos',
      paragraphs: ['Upload any photos that show where you parked.'],
      requirementsLabel: 'What you can upload',
      requirements: ['JPG and PNG files', 'Up to 2 photos', 'Up to 1 MB for each photo'],
      requirementsWarning: 'You can’t upload .zip files.',
      photosLabel: 'Choose a photo',
      whatPhotoShowsLabel: 'What does it show? (optional)',
      uploadGuidance: 'Choose a photo, then press “Upload photo”.',
      uploadButton: 'Upload photo',
      errors: {
        photos: {
          [ErrorCode.NO_FILE_CHOSEN]: 'Choose a photo to upload',
          [ErrorCode.FILE_TOO_BIG]: 'The photo must be 1 MB or smaller',
          [ErrorCode.WRONG_FILE_TYPE]: 'The photo must be a JPG or PNG',
          [ErrorCode.TOO_MANY_FILES]: 'You can only upload 2 photos. Delete one to upload another',
          [ErrorCode.UPLOAD_FAILED]: 'The photo couldn’t be uploaded or deleted. Try again',
        },
        whatPhotoShows: {
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'What it shows must not include a link',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'What it shows must not include HTML',
        },
      },
    },
    cy: {
      title: 'Lluniau',
      paragraphs: ['Llwythwch unrhyw luniau sy’n dangos ble wnaethoch chi barcio.'],
      requirementsLabel: 'Beth y gallwch ei lwytho',
      requirements: ['Ffeiliau JPG a PNG', 'Hyd at 2 lun', 'Hyd at 1 MB ar gyfer pob llun'],
      requirementsWarning: 'Ni allwch lwytho ffeiliau .zip.',
      photosLabel: 'Dewiswch lun',
      whatPhotoShowsLabel: 'Beth mae’n ei ddangos? (dewisol)',
      uploadGuidance: 'Dewiswch lun, yna pwyswch “Llwytho llun”.',
      uploadButton: 'Llwytho llun',
      errors: {
        photos: {
          [ErrorCode.NO_FILE_CHOSEN]: 'Dewiswch lun i’w lwytho',
          [ErrorCode.FILE_TOO_BIG]: 'Rhaid i’r llun fod yn 1 MB neu lai',
          [ErrorCode.WRONG_FILE_TYPE]: 'Rhaid i’r llun fod yn JPG neu PNG',
          [ErrorCode.TOO_MANY_FILES]: 'Dim ond 2 lun y gallwch eu llwytho. Dilëwch un i lwytho un arall',
          [ErrorCode.UPLOAD_FAILED]: 'Nid oedd modd llwytho na dileu’r llun. Rhowch gynnig arall arni',
        },
        whatPhotoShows: {
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Ni ddylai’r hyn y mae’n ei ddangos gynnwys dolen',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Ni ddylai’r hyn y mae’n ei ddangos gynnwys HTML',
        },
      },
    },
  },
});
