import { execSync } from 'child_process';

import config from 'config';
import { Application } from 'express';
import { get, set } from 'lodash';

import { PropertiesVolume } from '.';

jest.mock('child_process');
jest.mock('config', () => ({ get: jest.fn(), has: jest.fn() }));

const developmentApp = { locals: { developmentMode: true } } as unknown as Application;

describe('PropertiesVolume in development mode', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    set(config, 'services.idam.clientSecret', 'configured');
  });

  test('replaces configured secrets with those from Key Vault when enabled', () => {
    jest.mocked(config.get).mockReturnValue(true);
    jest.mocked(execSync).mockReturnValue(Buffer.from('from-key-vault\n'));

    new PropertiesVolume().enableFor(developmentApp);

    expect(config.get).toHaveBeenCalledWith('loadSecretsWithAzureCli');
    expect(get(config, 'services.idam.clientSecret')).toBe('from-key-vault');
  });

  test('keeps configured secrets and never calls the Azure CLI when disabled', () => {
    jest.mocked(config.get).mockReturnValue(false);

    new PropertiesVolume().enableFor(developmentApp);

    expect(execSync).not.toHaveBeenCalled();
    expect(get(config, 'services.idam.clientSecret')).toBe('configured');
  });
});
