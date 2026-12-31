/**
 * Keeps personal information out of the logs when a request to another service fails.
 */
import { AxiosError } from 'axios';
import { LoggerInstance } from 'winston';

/**
 * Makes a request to another service. If it fails, this logs the details, then throws a new error to replace the original
 * one.
 *
 * The original error includes the whole request, with the user's answers and access token. Those are personal, so they must
 * not reach the logs. The new error leaves them out.
 *
 * @param service the name of the other service, for the logs
 */
export const requestAndLogErrors = async <Result>(
  service: string,
  logger: LoggerInstance,
  request: () => Promise<Result>
): Promise<Result> => {
  try {
    return await request();
  } catch (error) {
    const { config, response, message } = error as AxiosError;
    logger.error(`${service} error: ${config?.method} ${config?.url} ${response?.status ?? message}`);
    logger.info('Response: ', response?.data);
    throw new Error(`Could not save to ${service}`);
  }
};
