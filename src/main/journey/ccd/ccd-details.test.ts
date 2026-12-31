import { AppSession } from '../../app/controller/AppRequest';

import { CcdDetails } from './ccd-details';

interface Answers {
  fullName: string;
  witnessName?: string;
  witnessPhoneNumber?: string;
}

const ccd = new CcdDetails<Answers>({
  caseType: 'ParkingAppeal',
  jurisdiction: 'ParkingTribunal',
  events: { create: 'create', update: 'update', submit: 'submit' },
  fields: {
    fullName: 'appellantName',
    witnessName: name => ({ witness: { name } }),
    witnessPhoneNumber: phoneNumber => ({ witness: { phoneNumber } }),
  },
  extraFieldsOnSubmit: session => ({ language: session.lang }),
});

const fullName = 'Sam Smith';
const witnessName = 'Jo Jones';
const witnessPhoneNumber = '01234 567890';

describe('toCcdData', () => {
  test('merges answers that are parts of the same CCD field', () => {
    expect(ccd.toCcdData({ fullName, witnessName, witnessPhoneNumber })).toEqual({
      appellantName: fullName,
      witness: { name: witnessName, phoneNumber: witnessPhoneNumber },
    });
  });

  test('leaves out questions that have not been answered', () => {
    expect(ccd.toCcdData({ fullName, witnessName: undefined })).toEqual({ appellantName: fullName });
  });
});

describe('toCcdUpdate', () => {
  const allAnswers = { fullName, witnessName, witnessPhoneNumber };

  test('sends a field that was not answered before', () => {
    expect(ccd.toCcdUpdate({ fullName }, { fullName, witnessName })).toEqual({ witness: { name: witnessName } });
  });

  test('sends only the fields that have changed', () => {
    expect(ccd.toCcdUpdate({ ...allAnswers, fullName: 'Sam Smyth' }, allAnswers)).toEqual({ appellantName: fullName });
  });

  test('sends nothing if nothing has changed', () => {
    expect(ccd.toCcdUpdate(allAnswers, { ...allAnswers })).toEqual({});
  });

  test('sends the whole field when only part of it has changed', () => {
    expect(ccd.toCcdUpdate({ ...allAnswers, witnessPhoneNumber: '09876 543210' }, allAnswers)).toEqual({
      witness: { name: witnessName, phoneNumber: witnessPhoneNumber },
    });
  });

  test('keeps the rest of a field when part of it is removed', () => {
    expect(ccd.toCcdUpdate(allAnswers, { fullName, witnessName })).toEqual({ witness: { name: witnessName } });
  });

  test('blanks a field when every part of it is removed', () => {
    expect(ccd.toCcdUpdate(allAnswers, { fullName })).toEqual({ witness: null });
  });
});

describe('toCcdSubmission', () => {
  test('sends every answer, and blanks any other field that was sent earlier', () => {
    expect(ccd.toCcdSubmission({ fullName }, ['appellantName', 'witness'], { lang: 'cy' } as AppSession)).toEqual({
      appellantName: fullName,
      witness: null,
      language: 'cy',
    });
  });
});
