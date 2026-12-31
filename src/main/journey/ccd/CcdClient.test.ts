import axios from 'axios';

import { CcdClient, getCcdClient } from './CcdClient';

jest.mock('../../app/auth/service/get-service-auth-token', () => ({ getServiceAuthToken: () => 'service-token' }));

const http = { get: jest.fn(), post: jest.fn() };
const logger = { info: jest.fn(), error: jest.fn() };
const client = new CcdClient(http as never, logger as never);

const failure = (status: number) => ({
  config: { method: 'post', url: '/cases/1234/events', data: 'private answers' },
  response: { status, data: 'details' },
});

describe('CcdClient', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    http.get.mockResolvedValue({ data: { token: 'event-token' } });
  });

  test('creates a case', async () => {
    http.post.mockResolvedValue({ data: { id: '1234' } });

    expect(await client.createCase('ParkingAppeal', 'create', { name: 'Sam' })).toBe('1234');
    expect(http.get).toHaveBeenCalledWith('/case-types/ParkingAppeal/event-triggers/create');
    expect(http.post).toHaveBeenCalledWith('/case-types/ParkingAppeal/cases', {
      data: { name: 'Sam' },
      event: { id: 'create' },
      event_token: 'event-token',
    });
  });

  test('updates a case', async () => {
    http.post.mockResolvedValue({});

    await client.updateCase('1234', 'update', { name: 'Sam' });
    expect(http.get).toHaveBeenCalledWith('/cases/1234/event-triggers/update');
    expect(http.post).toHaveBeenCalledWith('/cases/1234/events', {
      data: { name: 'Sam' },
      event: { id: 'update' },
      event_token: 'event-token',
    });
  });

  test.each([502, 504])('tries an update again after a %s', async status => {
    http.post.mockRejectedValueOnce(failure(status)).mockResolvedValueOnce({});

    await client.updateCase('1234', 'update', {});
    expect(http.post).toHaveBeenCalledTimes(2);
  });

  test('gives up after three retries', async () => {
    http.post.mockRejectedValue(failure(504));

    await expect(client.updateCase('1234', 'update', {})).rejects.toThrow('Could not save to CCD');
    expect(http.post).toHaveBeenCalledTimes(4);
  });

  test('does not retry other failures, or log the answers', async () => {
    http.post.mockRejectedValue(failure(422));

    await expect(client.updateCase('1234', 'update', {})).rejects.toThrow('Could not save to CCD');
    expect(http.post).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith('CCD error: post /cases/1234/events 422');
    expect(JSON.stringify([logger.error.mock.calls, logger.info.mock.calls])).not.toContain('private answers');
  });
});

test('getCcdClient signs requests as the user and this service', () => {
  const create = jest.spyOn(axios, 'create').mockReturnValue(http as never);

  getCcdClient({ accessToken: 'user-token' } as never, logger as never);
  expect(create.mock.calls[0][0]!.headers).toMatchObject({
    Authorization: 'Bearer user-token',
    ServiceAuthorization: 'service-token',
  });
});
