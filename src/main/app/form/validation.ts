import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { validate as isValidEmail } from 'email-validator';
import { isEmpty } from 'lodash';

import { ErrorCode } from '../../journey/error-codes';
import { CaseDate } from '../case/case';

import { FormError } from './Form';

dayjs.extend(customParseFormat);

/**
 * Function to validate a field value. Can return simply a {@link FormError.errorType} string, but can optionally return
 * a {@link FormError} if greater control is needed.
 */
export type Validator = (value: unknown) => void | string | FormError | Omit<FormError, 'propertyName'>;

export type DateValidator = (caseDate: CaseDate | undefined) => void | Omit<FormError, 'propertyName'>;

/** `parseInt` and `+` are both overly permissive in different ways. Check both. */
const parseSmallInteger = (value: string): number | undefined => {
  const unitaryPlus = +value;
  const parsedInt = Number.parseInt(value, 10);
  if (unitaryPlus !== parsedInt) {
    // Either they are numbers but not equal (e.g. 1.1 vs 1) or one or both is NaN (since NaN !== NaN).
    // Either way it should not be parsed as a valid integer.
    return undefined;
  }
  return parsedInt;
};

const isLeapYear = (year: number): boolean => {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
};

export const isFieldFilledIn: Validator = value => {
  if (!value || typeof value !== 'string' || value.trim().length === 0) {
    return ErrorCode.REQUIRED;
  }
};

export const isFileNameValid = (filename: string | undefined): filename is string => {
  if (typeof filename !== 'string' || isFieldFilledIn(filename) || filename === '.' || filename === '..') {
    return false;
  }

  if (filename.includes('/') || /[<>"\\|?*]/.test(filename)) {
    return false;
  }

  return Array.from(filename).every(character => {
    const characterCode = character.codePointAt(0);

    return characterCode !== undefined && characterCode >= 32 && characterCode !== 127;
  });
};

export const isCICAReferenceNumberAcceptable: Validator = value => {
  const allowedFirstCharacters = ['G', 'X', 'g', 'x'];
  if (value && !allowedFirstCharacters.includes(value[0])) {
    return ErrorCode.INVALID;
  }
};

export const normaliseCCDReferenceNumber = (value: string): string => value.replace(/[ -]/g, '');

export const isCCDReferenceNumberAcceptable: Validator = value => {
  if (typeof value !== 'string' || !/^\d{16}$/.test(normaliseCCDReferenceNumber(value))) {
    return ErrorCode.INVALID;
  }
};

export const isDateInputNotFilled: DateValidator = date => {
  if (!date || (isEmpty(date.day) && isEmpty(date.month) && isEmpty(date.year))) {
    return { errorType: ErrorCode.REQUIRED, subitemNames: ['day', 'month', 'year'] };
  } else if (isEmpty(date.day) && isEmpty(date.month)) {
    return { errorType: ErrorCode.INCOMPLETE_DAY_AND_MONTH, subitemNames: ['day', 'month'] };
  } else if (isEmpty(date.day) && isEmpty(date.year)) {
    return { errorType: ErrorCode.INCOMPLETE_DAY_AND_YEAR, subitemNames: ['day', 'year'] };
  } else if (isEmpty(date.month) && isEmpty(date.year)) {
    return { errorType: ErrorCode.INCOMPLETE_MONTH_AND_YEAR, subitemNames: ['month', 'year'] };
  } else if (isEmpty(date.day)) {
    return { errorType: ErrorCode.INCOMPLETE_DAY, subitemNames: ['day'] };
  } else if (isEmpty(date.month)) {
    return { errorType: ErrorCode.INCOMPLETE_MONTH, subitemNames: ['month'] };
  } else if (isEmpty(date.year)) {
    return { errorType: ErrorCode.INCOMPLETE_YEAR, subitemNames: ['year'] };
  } else {
    return;
  }
};

export const isDateInputInvalid: DateValidator = date => {
  if (!date) {
    // Caught by a different validator.
    return;
  }

  /** Each part is valid until proven invalid. We use object instead of set to ensure ordering. */
  const invalidParts = { day: false, month: false, year: false };

  const day = parseSmallInteger(date.day);
  const month = parseSmallInteger(date.month);
  const year = parseSmallInteger(date.year);

  invalidParts.day = day === undefined || day < 1 || day > 31;
  invalidParts.month = month === undefined || month < 1 || month > 12;
  invalidParts.year = year === undefined || year < 1000;

  if (!invalidParts.day && !invalidParts.month) {
    // Could still be an invalid day for that month
    const monthLength = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    // use ! because if they were undefined we'd have found them invalid above.
    if (day! > monthLength[month! - 1]) {
      invalidParts.day = true;
      invalidParts.month = true;
    }
  }

  if (!invalidParts.day && !invalidParts.month && !invalidParts.year) {
    // Could still be an invalid day for that month in that year (i.e. 29th Feb on a non-leap year)
    if (day === 29 && month === 2 && !isLeapYear(year!)) {
      invalidParts.day = true;
      invalidParts.month = true;
      invalidParts.year = true;
    }
  }

  /** e.g. ['day', 'year'] */
  const invalidPartsArray = Object.keys(invalidParts).filter(
    part => invalidParts[part]
  ) as (keyof typeof invalidParts)[];

  if (invalidPartsArray.length === 0) {
    return;
  }

  if (invalidPartsArray.length === 1) {
    const part = invalidPartsArray[0];
    return {
      errorType: {
        day: ErrorCode.INVALID_DAY,
        month: ErrorCode.INVALID_MONTH,
        year: ErrorCode.INVALID_YEAR,
      }[part],
      subitemNames: invalidPartsArray,
    };
  }

  return { errorType: ErrorCode.INVALID, subitemNames: invalidPartsArray };
};

export const isFutureDate: DateValidator = date => {
  if (!date) {
    return;
  }

  const enteredDate = new Date(+date.year, +date.month - 1, +date.day);
  if (new Date() < enteredDate) {
    return { errorType: ErrorCode.INVALID_DATE_IN_FUTURE, subitemNames: ['day', 'month', 'year'] };
  }
};

export const isObsoleteDate: DateValidator = date => {
  if (!date) {
    return;
  }

  const enteredDate = new Date(+date.year, +date.month - 1, +date.day);
  if (new Date('1900-01-01') > enteredDate) {
    return { errorType: ErrorCode.INVALID_DATE_OBSOLETE, subitemNames: ['day', 'month', 'year'] };
  }
};

export const isInvalidPostcode: Validator = value => {
  const fieldNotFilledIn = isFieldFilledIn(value);
  if (fieldNotFilledIn) {
    return fieldNotFilledIn;
  }

  const trimmedPostcode = (value as string).trim();

  if (!trimmedPostcode.match(/^(?=.*\d)[a-zA-Z0-9]+(?:[\s-]+[a-zA-Z0-9]+)*$/)) {
    return ErrorCode.INVALID;
  }
};

export const isPhoneNoValid: Validator = value => {
  if (typeof value === 'string') {
    return !/^$|^[0-9 +()-]{11,}$/.exec(value) ? ErrorCode.INVALID : undefined;
  }
};

export const isEmailValid: Validator = value => {
  if (isEmpty(value)) {
    return;
  }

  if (!isValidEmail(value as string)) {
    return ErrorCode.INVALID;
  }
};

export const isMarkDownLinkIncluded: Validator = value => {
  if (value) {
    const valueToValidate = String(value);
    const firstIndex = valueToValidate.indexOf('[');
    const secondIndex = valueToValidate.indexOf(')');

    if (firstIndex !== -1 && secondIndex !== -1 && firstIndex < secondIndex) {
      const subStringToValidate = valueToValidate.substring(firstIndex, secondIndex + 1);
      if (subStringToValidate && new RegExp(/^\[(.*?)]\((https?:\/\/.*?)\)$/).exec(subStringToValidate)) {
        return ErrorCode.CONTAINS_MARKDOWN_LINK;
      }
    }
  }
};

export const containsInvalidCharacters: Validator = value => {
  if (value && (value as string).match(/[<>]/gu)) {
    return ErrorCode.CONTAINS_INVALID_CHARACTERS;
  }
};
