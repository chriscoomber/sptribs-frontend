import { mockRequest } from '../../../test/unit/utils/mockRequest';
import { mockResponse } from '../../../test/unit/utils/mockResponse';
import { ResourceReader } from '../../modules/resourcereader/ResourceReader';

import CicaConfirmNewGetController from './get';

describe('CicaConfirmNewGetController', () => {
  const controller = new CicaConfirmNewGetController();

  const resourceLoader = new ResourceReader();
  resourceLoader.Loader('cica-confirm-new');

  const translations = resourceLoader.getFileContents().translations;
  const errors = resourceLoader.getFileContents().errors;

  const ccdReference = '1234567890123456';

  test('Should render the confirm new page in English', async () => {
    const req = mockRequest({
      session: { dashboardCase: { ccdReferenceNumber: ccdReference } },
    });
    const res = mockResponse();

    await controller.get(req, res);

    expect(res.render).toHaveBeenCalledWith(
      'cica-confirm-new/template',
      expect.objectContaining({
        ...translations.en,
        errors: {
          ...errors.en,
        },
      })
    );
    expect(res.locals.ccdReferenceNumber).toBe(ccdReference);
  });

  test('Should render the confirm new page in Welsh', async () => {
    const req = mockRequest({
      session: { dashboardCase: { ccdReferenceNumber: ccdReference } },
    });
    req.session.lang = 'cy';

    const res = mockResponse();

    await controller.get(req, res);

    expect(res.render).toHaveBeenCalledWith(
      'cica-confirm-new/template',
      expect.objectContaining({
        ...translations.cy,
        errors: {
          ...errors.cy,
        },
      })
    );
    expect(res.locals.ccdReferenceNumber).toBe(ccdReference);
  });
});
