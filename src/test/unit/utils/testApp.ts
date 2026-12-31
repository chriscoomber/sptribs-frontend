import { once } from 'events';
import { AddressInfo } from 'net';

import express, { Application, urlencoded } from 'express';
import session from 'express-session';

import { ErrorHandler } from '../../../main/modules/error-handler';
import { FileUpload } from '../../../main/modules/fileupload';
import { LanguageToggle } from '../../../main/modules/i18n';
import { Nunjucks } from '../../../main/modules/nunjucks';

const logger = { info: jest.fn(), error: jest.fn() };

interface Response {
  /** Where the browser is sent next, if anywhere. */
  redirect: string | null;
  status: number;
  html: string;
}

/**
 * An Express app with the real templates, and one user, whose browser has no JavaScript. Call `start` before using it, and
 * `stop` afterwards.
 */
export class TestApp<Session extends object> {
  /** The user's session. Tests can look at it or change it. */
  session = {} as Session;

  private server?: ReturnType<Application['listen']>;
  private origin?: string;

  constructor(private readonly addRoutes: (app: Application) => void) {}

  async start(): Promise<void> {
    const app = express();
    app.use(urlencoded({ extended: false }));
    new FileUpload().enableFor(app);
    new ErrorHandler().enableFor(app, logger as never);
    new Nunjucks().enableFor(app);
    app.use((req, res, next) => {
      // Copied through JSON, as a real session store does.
      const stored = JSON.parse(JSON.stringify(this.session));
      const save = (done?: () => void) => {
        const { save: _save, ...data } = req.session;
        this.session = JSON.parse(JSON.stringify(data));
        done?.();
      };
      req.session = { user: { id: '1' }, ...stored, save } as unknown as session.Session & session.SessionData;
      res.on('finish', () => save());
      next();
    });
    new LanguageToggle().enableFor(app);
    this.addRoutes(app);

    this.server = app.listen(0);
    await once(this.server, 'listening');
    this.origin = `http://localhost:${(this.server.address() as AddressInfo).port}`;
  }

  async stop(): Promise<void> {
    if (this.server) {
      this.server.close();
      await once(this.server, 'close');
    }
  }

  async open(path: string): Promise<Response> {
    const response = await fetch(this.origin + path, { redirect: 'manual' });
    return { redirect: response.headers.get('location'), status: response.status, html: await response.text() };
  }

  /** Submits a page, and returns where the browser is sent next. An array is sent as several values with the same name. */
  async submit(path: string, body: Record<string, string | string[]>): Promise<string | null> {
    const params = Object.entries(body).flatMap(([name, value]) => [value].flat().map(item => [name, item]));
    return this.post(path, new URLSearchParams(params));
  }

  /**
   * Submits a form that has a box for choosing a file, and returns where the browser is sent next. If no file is chosen, a
   * browser sends an empty one with no name.
   */
  async submitWithFile(path: string, body: Record<string, string>, file = new File([], '')): Promise<string | null> {
    const form = new FormData();
    for (const [name, value] of Object.entries(body)) {
      form.append(name, value);
    }
    form.append('documents', file);
    return this.post(path, form);
  }

  private async post(path: string, body: URLSearchParams | FormData): Promise<string | null> {
    const response = await fetch(this.origin + path, { method: 'POST', body, redirect: 'manual' });
    return response.headers.get('location');
  }
}
