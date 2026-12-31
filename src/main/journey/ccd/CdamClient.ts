/**
 * Stores the files that users upload, and deletes them.
 */
import axios, { AxiosInstance } from 'axios';
import config from 'config';
import { UploadedFile } from 'express-fileupload';
import FormData from 'form-data';
import { StatusCodes } from 'http-status-codes';
import { LoggerInstance } from 'winston';

import { getServiceAuthToken } from '../../app/auth/service/get-service-auth-token';
import { UserDetails } from '../../app/controller/AppRequest';
import type { UploadedDocument } from '../uploads/upload-page';

import { requestAndLogErrors } from './request-and-log-errors';

/**
 * Uses CDAM (Case Document Access Management) on behalf of the signed-in user. It is the HMCTS service that stores the
 * files for CCD cases, and controls who can open them. The case in CCD only holds a link to each file.
 */
export class CdamClient {
  constructor(
    private readonly client: AxiosInstance,
    private readonly logger: LoggerInstance
  ) {}

  /** `caseType` and `jurisdiction` are the CCD ones for the case that the file will be added to. */
  public async upload(file: UploadedFile, caseType: string, jurisdiction: string): Promise<UploadedDocument> {
    const form = new FormData();
    form.append('caseTypeId', caseType);
    form.append('jurisdictionId', jurisdiction);
    form.append('classification', 'PUBLIC');
    form.append('files', file.data, file.name);

    return requestAndLogErrors('CDAM', this.logger, async () => {
      const response = await this.client.post('/cases/documents', form, {
        headers: form.getHeaders(),
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        timeout: config.get('uploadTimeout'),
      });
      const [document] = response.data.documents;
      const url: string = document._links.self.href;
      return {
        id: url.slice(url.lastIndexOf('/') + 1),
        name: document.originalDocumentName,
        url,
        binaryUrl: document._links.binary.href,
      };
    });
  }

  /** Does nothing if the file has been deleted already, which can happen if the user clicks twice. */
  public async delete(id: string): Promise<void> {
    await requestAndLogErrors('CDAM', this.logger, () =>
      this.client.delete(`/cases/documents/${id}`, {
        validateStatus: status => (status >= 200 && status < 300) || status === StatusCodes.NOT_FOUND,
      })
    );
  }
}

export const getCdamClient = (user: UserDetails, logger: LoggerInstance): CdamClient =>
  new CdamClient(
    axios.create({
      baseURL: config.get('services.cdam.url'),
      headers: {
        Authorization: `Bearer ${user.accessToken}`,
        ServiceAuthorization: getServiceAuthToken(),
        'user-id': user.id,
      },
    }),
    logger
  );
