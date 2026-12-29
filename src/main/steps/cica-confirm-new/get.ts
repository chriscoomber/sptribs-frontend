import autobind from 'autobind-decorator';
import { Response } from 'express';

import { AppRequest } from '../../app/controller/AppRequest';
import { GetController } from '../../app/controller/GetController';

import { generateContent } from './content';

@autobind
export default class CicaConfirmNewGetController extends GetController {
  constructor() {
    super('cica-confirm-new/template', generateContent);
  }

  public async get(req: AppRequest, res: Response): Promise<void> {
    res.locals.ccdReferenceNumber = req.session.dashboardCase?.ccdReferenceNumber;
    await super.get(req, res);
  }
}
