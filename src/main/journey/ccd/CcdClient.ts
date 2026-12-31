/**
 * Sends a journey's answers to CCD.
 */
import axios, { AxiosError, AxiosInstance } from 'axios';
import config from 'config';
import { LoggerInstance } from 'winston';

import { getServiceAuthToken } from '../../app/auth/service/get-service-auth-token';
import { UserDetails } from '../../app/controller/AppRequest';

import { CcdData } from './ccd-details';

const MAX_RETRIES = 3;

/** Creates and updates cases of any type in CCD, on behalf of the signed-in user. */
export class CcdClient {
  constructor(
    private readonly client: AxiosInstance,
    private readonly logger: LoggerInstance
  ) {}

  /**
   * Returns the ID of the new case.
   *
   * Unlike an update, this isn't tried again if CCD times out. CCD might have created the case anyway, and trying again
   * could create a second one.
   */
  public async createCase(caseType: string, event: string, data: CcdData): Promise<string> {
    return this.requestAndLogErrors(async () => {
      const trigger = await this.client.get(`/case-types/${caseType}/event-triggers/${event}`);
      const response = await this.client.post(`/case-types/${caseType}/cases`, {
        data,
        event: { id: event },
        event_token: trigger.data.token,
      });
      return response.data.id;
    });
  }

  /**
   * Tries again if CCD times out. That can't save the same change twice, because CCD refuses an event token once the case
   * has changed.
   */
  public async updateCase(caseId: string, event: string, data: CcdData): Promise<void> {
    return this.requestAndLogErrors(async () => {
      const trigger = await this.client.get(`/cases/${caseId}/event-triggers/${event}`);
      const body = { data, event: { id: event }, event_token: trigger.data.token };
      for (let retries = 0; ; retries++) {
        try {
          await this.client.post(`/cases/${caseId}/events`, body);
          return;
        } catch (error) {
          if (retries === MAX_RETRIES || ![502, 504].includes(error.response?.status)) {
            throw error;
          }
          this.logger.info(`CCD returned ${error.response.status}, so trying again (retry ${retries + 1})`);
        }
      }
    });
  }

  /**
   * Makes a request to CCD. If it fails, this logs the details, then throws a new error to replace the original one.
   *
   * The original error includes the whole request, with the user's answers and access token. Those are personal, so they
   * must not reach the logs. The new error leaves them out.
   */
  private async requestAndLogErrors<T>(request: () => Promise<T>): Promise<T> {
    try {
      return await request();
    } catch (error) {
      const { config: sent, response, message } = error as AxiosError;
      this.logger.error(`CCD error: ${sent?.method} ${sent?.url} ${response?.status ?? message}`);
      this.logger.info('Response: ', response?.data);
      throw new Error('Could not save to CCD');
    }
  }
}

export const getCcdClient = (user: UserDetails, logger: LoggerInstance): CcdClient =>
  new CcdClient(
    axios.create({
      baseURL: config.get('services.ccd.url'),
      headers: {
        Authorization: `Bearer ${user.accessToken}`,
        ServiceAuthorization: getServiceAuthToken(),
        Accept: '*/*',
        'Content-Type': 'application/json',
        // CCD's name for its v2 API. It rejects these requests without this header.
        experimental: 'true',
      },
    }),
    logger
  );
