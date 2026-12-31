import { CcdDetails, toCcdData, toCcdUpdate } from './ccd-details';

interface Answers {
  fullName: string;
  witnessName?: string;
  witnessPhoneNumber?: string;
}

const ccd: CcdDetails<Answers> = {
  caseType: 'ParkingAppeal',
  events: { create: 'create', update: 'update', submit: 'submit' },
  fields: {
    fullName: 'appellantName',
    witnessName: name => ({ witness: { name } }),
    witnessPhoneNumber: phoneNumber => ({ witness: { phoneNumber } }),
  },
};

const fullName = 'Sam Smith';
const witnessName = 'Jo Jones';
const witnessPhoneNumber = '01234 567890';

describe('toCcdData', () => {
  test('merges answers that are parts of the same CCD field', () => {
    expect(toCcdData(ccd, { fullName, witnessName, witnessPhoneNumber })).toEqual({
      appellantName: fullName,
      witness: { name: witnessName, phoneNumber: witnessPhoneNumber },
    });
  });

  test('leaves out questions that have not been answered', () => {
    expect(toCcdData(ccd, { fullName, witnessName: undefined })).toEqual({ appellantName: fullName });
  });
});

describe('toCcdUpdate', () => {
  test('sends only the fields that the changed answers are saved in', () => {
    expect(toCcdUpdate(ccd, { fullName, witnessName }, [{ fullName }])).toEqual({ appellantName: fullName });
  });

  test('sends the whole field when only part of it has changed', () => {
    const answers = { fullName, witnessName, witnessPhoneNumber };
    expect(toCcdUpdate(ccd, answers, [{ witnessPhoneNumber }])).toEqual({
      witness: { name: witnessName, phoneNumber: witnessPhoneNumber },
    });
  });

  test('keeps the rest of a field when part of it is removed', () => {
    expect(toCcdUpdate(ccd, { fullName, witnessName }, [{ witnessPhoneNumber }])).toEqual({
      witness: { name: witnessName },
    });
  });

  test('blanks a field when every part of it is removed', () => {
    expect(toCcdUpdate(ccd, { fullName }, [{ witnessName, witnessPhoneNumber }])).toEqual({ witness: null });
  });
});
