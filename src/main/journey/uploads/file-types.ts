/**
 * The types of file that pages can accept.
 */

/** The browser sends one of these MIME types with each file. */
const MIME_TYPES = {
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  jpg: ['image/jpeg'],
  mp3: ['audio/mpeg'],
  mp4: ['audio/mp4', 'video/mp4'],
  pdf: ['application/pdf'],
  png: ['image/png'],
  rtf: ['application/rtf', 'text/rtf'],
  txt: ['text/plain'],
  xls: ['application/vnd.ms-excel'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
};

export type FileType = keyof typeof MIME_TYPES;

export const isFileOfType = (mimeType: string, fileTypes: FileType[]): boolean =>
  fileTypes.some(fileType => MIME_TYPES[fileType].includes(mimeType));
