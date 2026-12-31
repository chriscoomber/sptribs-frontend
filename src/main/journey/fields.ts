/**
 * Parts of form fields that more than one page uses.
 */
import { FormInput } from '../app/form/Form';

/** The three boxes of a date. Use this as the `values` of a field whose `type` is `date`. */
export const DATE_BOXES: FormInput[] = [
  {
    name: 'day',
    label: l => l.dateFormat['day'],
    classes: 'govuk-input--width-2',
    attributes: { maxLength: 2, pattern: '[0-9]*', inputMode: 'numeric' },
  },
  {
    name: 'month',
    label: l => l.dateFormat['month'],
    classes: 'govuk-input--width-2',
    attributes: { maxLength: 2, pattern: '[0-9]*', inputMode: 'numeric' },
  },
  {
    name: 'year',
    label: l => l.dateFormat['year'],
    classes: 'govuk-input--width-4',
    attributes: { maxLength: 4, pattern: '[0-9]*', inputMode: 'numeric' },
  },
];
