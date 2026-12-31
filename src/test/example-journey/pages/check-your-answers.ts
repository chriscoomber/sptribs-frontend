import { getFormattedDate } from '../../../main/app/case/answers/formatDate';
import { YesOrNo } from '../../../main/app/case/definition';
import {
  CheckYourAnswersPage,
  Section,
  defineCheckYourAnswersPage,
} from '../../../main/journey/check-your-answers/check-your-answers-page';
import type { ParkingAnswers } from '../journey';

import { ANYTHING_ELSE } from './anything-else';
import { HAS_WITNESS } from './has-witness';
import { PHOTOS } from './photos';
import { WITNESS_DETAILS } from './witness-details';
import { YOUR_DETAILS } from './your-details';

/**
 * The last page before the user submits. It has the wording, and which answers to list. The shared code does the rest:
 * showing them, the links to change them, and submitting.
 */
export const CHECK_YOUR_ANSWERS: CheckYourAnswersPage<ParkingAnswers> = defineCheckYourAnswersPage({
  path: '/parking-appeal/check-your-answers',
  text: {
    en: {
      title: 'Check your answers',
      change: 'Change',
      submitTitle: 'Submit your appeal',
      declaration: 'By submitting this appeal, you confirm that your answers are correct.',
      continue: 'Submit',
      errorSubmitting: 'Your appeal couldn’t be submitted. Try again later',
      appellant: 'You',
      fullName: 'Name',
      dateOfBirth: 'Date of birth',
      witness: 'Witness',
      hasWitness: 'Did anyone see what happened?',
      yes: 'Yes',
      no: 'No',
      phoneNumber: 'Phone number',
      otherDetails: 'Other details',
      anythingElse: 'Anything else',
      photos: 'Photos',
    },
    cy: {
      title: 'Gwiriwch eich atebion',
      change: 'Newid',
      submitTitle: 'Cyflwyno eich apêl',
      declaration: 'Trwy gyflwyno’r apêl hon, rydych yn cadarnhau bod eich atebion yn gywir.',
      continue: 'Cyflwyno',
      errorSubmitting: 'Nid oedd modd cyflwyno eich apêl. Rhowch gynnig arall arni’n hwyrach',
      appellant: 'Chi',
      fullName: 'Enw',
      dateOfBirth: 'Dyddiad geni',
      witness: 'Tyst',
      hasWitness: 'A welodd unrhyw un beth ddigwyddodd?',
      yes: 'Do',
      no: 'Naddo',
      phoneNumber: 'Rhif ffôn',
      otherDetails: 'Manylion eraill',
      anythingElse: 'Unrhyw beth arall',
      photos: 'Lluniau',
    },
  },
  getSections: (answers: Partial<ParkingAnswers>, text, language) => {
    const hasWitness = answers.hasWitness === YesOrNo.YES;

    const appellant: Section = {
      title: text.appellant,
      rows: [
        { label: text.fullName, answer: answers.fullName, changeOn: YOUR_DETAILS.path },
        {
          label: text.dateOfBirth,
          answer: getFormattedDate(answers.dateOfBirth, language),
          changeOn: YOUR_DETAILS.path,
        },
      ],
    };

    const witness: Section = {
      title: text.witness,
      rows: [{ label: text.hasWitness, answer: hasWitness ? text.yes : text.no, changeOn: HAS_WITNESS.path }],
    };
    if (hasWitness) {
      witness.rows.push(
        { label: text.fullName, answer: answers.witnessName, changeOn: WITNESS_DETAILS.path },
        { label: text.phoneNumber, answer: answers.witnessPhoneNumber, changeOn: WITNESS_DETAILS.path }
      );
    }

    const otherDetails: Section = {
      title: text.otherDetails,
      rows: [
        { label: text.anythingElse, answer: answers.anythingElse, changeOn: ANYTHING_ELSE.path },
        {
          label: text.photos,
          answer: answers.photos?.map(photo => photo.name).join(', '),
          changeOn: PHOTOS.path,
        },
      ],
    };

    return [appellant, witness, otherDetails];
  },
});
