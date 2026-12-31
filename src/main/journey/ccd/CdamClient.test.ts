import { CdamClient } from './CdamClient';

const http = { post: jest.fn(), delete: jest.fn() };
const logger = { info: jest.fn(), error: jest.fn() };
const client = new CdamClient(http as never, logger as never);

const file = { name: 'car.jpg', data: Buffer.from('contents') } as never;

const failure = {
  config: { method: 'post', url: '/cases/documents', data: 'private file' },
  response: { status: 500, data: 'details' },
};

describe('CdamClient', () => {
  beforeEach(() => jest.resetAllMocks());

  test('uploads a file', async () => {
    const url = 'http://cdam/cases/documents/1234';
    const _links = { self: { href: url }, binary: { href: `${url}/binary` } };
    http.post.mockResolvedValue({ data: { documents: [{ originalDocumentName: 'car.jpg', _links }] } });

    expect(await client.upload(file, 'ParkingAppeal', 'ParkingTribunal')).toEqual({
      id: '1234',
      name: 'car.jpg',
      url,
      binaryUrl: `${url}/binary`,
    });

    const [path, form] = http.post.mock.calls[0];
    expect(path).toBe('/cases/documents');
    const body = form.getBuffer().toString();
    expect(body).toMatch(/name="caseTypeId"\s+ParkingAppeal/);
    expect(body).toMatch(/name="jurisdictionId"\s+ParkingTribunal/);
    expect(body).toMatch(/name="files"; filename="car.jpg"[^]*contents/);
  });

  test('deletes a file, or does nothing if it has gone already', async () => {
    http.delete.mockResolvedValue({});
    await client.delete('1234');

    const [path, { validateStatus }] = http.delete.mock.calls[0];
    expect(path).toBe('/cases/documents/1234');
    expect([204, 404, 403, 500].map(validateStatus)).toEqual([true, true, false, false]);
  });

  test('does not log the file when a request fails', async () => {
    http.post.mockRejectedValue(failure);

    await expect(client.upload(file, 'ParkingAppeal', 'ParkingTribunal')).rejects.toThrow('Could not save to CDAM');
    expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('500'));
    expect(JSON.stringify([logger.error.mock.calls, logger.info.mock.calls])).not.toContain('private');
  });
});
