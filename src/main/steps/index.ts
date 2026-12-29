import * as fs from 'fs';

import { Case } from '../app/case/case';
import { AppRequest } from '../app/controller/AppRequest';
import { TranslationFn } from '../app/controller/GetController';
import { FormContent } from '../app/form/Form';

import { Step } from './constants';
import { edgecaseSequence } from './edge-case/edgecaseSequence';
import { CHECK_YOUR_ANSWERS, SUBJECT_DETAILS } from './urls';

export const getNextStepUrl = (req: AppRequest, data: Partial<Case>): string => {
  const currentStepIndex = edgecaseSequence.findIndex(s => s.url === req.path);
  if (currentStepIndex === -1) {
    return SUBJECT_DETAILS;
  }

  const currentStep = edgecaseSequence[currentStepIndex];

  if ('check-answers' in req.query) {
    // In a CYA flow. Find the next step in the list of pages to visit.
    const pagesToVisitInCya = [...(req.session.pagesToVisitInCya ?? []), CHECK_YOUR_ANSWERS];
    const remainingSteps = edgecaseSequence.slice(currentStepIndex + 1);
    const nextStep = remainingSteps.find(step => pagesToVisitInCya.includes(step.url));
    return nextStep ? nextStep.url : CHECK_YOUR_ANSWERS;
  }

  return currentStep.getNextStep(data);
};

const getStepFiles = (stepDir: string) => {
  const stepContentFile = `${stepDir}/content.ts`;
  const content = fs.existsSync(stepContentFile) ? require(stepContentFile) : {};
  const stepViewFile = `${stepDir}/template.njk`;
  const view = fs.existsSync(stepViewFile) ? stepViewFile : `${stepDir}/../../common/template.njk`;

  return { content, view };
};

export type StepWithContent = Step & {
  stepDir: string;
  generateContent: TranslationFn;
  form: FormContent;
  view: string;
};

const getStepsWithContent = (sequence: Step[], subDir = ''): StepWithContent[] => {
  const dir = __dirname;

  const results: StepWithContent[] = [];
  for (const step of sequence) {
    const stepDir = `${dir}${step.url.startsWith(subDir) ? step.url : `${subDir}${step.url}`}`;
    const { content, view } = getStepFiles(stepDir);
    results.push({ stepDir, ...step, ...content, view });
  }
  return results;
};

export const stepsWithContentEdgecase = getStepsWithContent(edgecaseSequence, '/edge-case');

export const stepsWithContent = [...stepsWithContentEdgecase];
