/**
 * In-memory stand-ins for every service the app calls, so that it can run without the HMCTS VPN.
 *
 * They all share one port, separated by a path prefix (see `start.ts`). They copy only the behaviour the app relies on,
 * and are written from this repository's code and docs, not checked against the real services.
 */
import { randomUUID } from 'crypto';

import express, { Request, Response, Router, json, urlencoded } from 'express';
import fileUpload, { FileArray, UploadedFile } from 'express-fileupload';

type CaseData = Record<string, unknown>;
type MockCase = { id: string; state: string; data: CaseData };
/** A write the app made, so that tests can assert on what was really sent. */
type RecordedCall = { type: string; caseId?: string; documentId?: string; data?: CaseData };

/** Case references with fixed behaviour on /cica-lookup. Any other reference is "not found". */
export const EXISTING_CASE = '1111222233334444';
export const FORBIDDEN_CASE = '4444333322221111';
/** The postcode that opens the dashboard for `EXISTING_CASE`. */
export const EXISTING_CASE_POSTCODE = 'SW1H 9AJ';

const STATE_AFTER_EVENT: Record<string, string> = {
  'citizen-cic-create-dss-application': 'DSS_Draft',
  'citizen-cic-submit-dss-application': 'DSS_Submitted',
};

const cases = new Map<string, MockCase>();
const documents = new Map<string, { name: string; mimetype: string; data: Buffer }>();
const eventTokens = new Set<string>();
let calls: RecordedCall[] = [];
let nextCaseId: number;

const reset = (): void => {
  cases.clear();
  documents.clear();
  eventTokens.clear();
  calls = [];
  nextCaseId = 1700000000000001;
  cases.set(EXISTING_CASE, {
    id: EXISTING_CASE,
    state: 'CaseManagement',
    data: { cicCaseFullName: 'Existing Subject', cicCaseEmail: 'existing@example.com' },
  });
};

const issueEventToken = (): string => {
  const token = randomUUID();
  eventTokens.add(token);
  return token;
};

/** Signs in immediately as a fixed citizen: there is no sign-in page. */
const idam = (): Router => {
  const router = Router();
  router.get('/o/authorize', (req, res) => res.redirect(`${req.query.redirect_uri}?code=mock-code`));
  router.post('/o/token', (req, res) => {
    const claims = {
      uid: 'mock-user-id',
      sub: 'citizen@example.com',
      given_name: 'Test',
      family_name: 'Citizen',
      roles: ['citizen'],
    };
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
    // The app decodes this token without checking its signature.
    res.json({ access_token: 'mock-access-token', id_token: `${encode({ alg: 'none' })}.${encode(claims)}.` });
  });
  router.get('/o/endSession', (req, res) => res.redirect(String(req.query.post_logout_redirect_uri ?? '/')));
  return router;
};

const s2s = (): Router => Router().post('/lease', (req, res) => res.send('mock-s2s-token'));

const ccd = (): Router => {
  const router = Router();

  /** Applies an event the way CCD does: fields that are sent replace the stored ones, and the whole case is returned. */
  const applyEvent = (mockCase: MockCase, req: Request, res: Response): void => {
    const { event, event_token: token, data } = req.body;
    if (!eventTokens.delete(token)) {
      res.status(422).json({ message: 'Event token is missing or already used' });
      return;
    }
    mockCase.data = { ...mockCase.data, ...data };
    mockCase.state = STATE_AFTER_EVENT[event.id] ?? mockCase.state;
    cases.set(mockCase.id, mockCase);
    calls.push({ type: event.id, caseId: mockCase.id, data });
    res.status(201).json(mockCase);
  };

  router.get('/case-types/:caseType/event-triggers/:event', (req, res) => res.json({ token: issueEventToken() }));
  router.post('/case-types/:caseType/cases', (req, res) =>
    applyEvent({ id: String(nextCaseId++), state: '', data: {} }, req, res)
  );
  router.get('/cases/:id/event-triggers/:event', (req, res) => {
    const mockCase = cases.get(req.params.id);
    return mockCase
      ? res.json({ token: issueEventToken(), case_details: mockCase })
      : res.status(404).json({ message: 'Case not found' });
  });
  router.post('/cases/:id/events', (req, res) => {
    const mockCase = cases.get(req.params.id);
    return mockCase ? applyEvent(mockCase, req, res) : res.status(404).json({ message: 'Case not found' });
  });
  return router;
};

const cdam = (): Router => {
  const router = Router();
  router.post('/cases/documents', fileUpload(), (req, res) => {
    const uploaded = [(req.files as FileArray | undefined)?.files ?? []].flat() as UploadedFile[];
    res.json({
      documents: uploaded.map(file => {
        const id = randomUUID();
        documents.set(id, file);
        calls.push({ type: 'document-uploaded', documentId: id });
        const href = `http://mock-dm-store/documents/${id}`;
        return {
          originalDocumentName: file.name,
          mimeType: file.mimetype,
          size: file.size,
          classification: 'PUBLIC',
          _links: { self: { href }, binary: { href: `${href}/binary` } },
        };
      }),
    });
  });
  router.delete('/cases/documents/:id', (req, res) => {
    calls.push({ type: 'document-deleted', documentId: req.params.id });
    return res.sendStatus(documents.delete(req.params.id) ? 204 : 404);
  });
  return router;
};

/** sptribs-case-api: the endpoints behind the citizen dashboard. */
const caseApi = (): Router => {
  const DOCUMENT_ID = '00000000-0000-4000-8000-000000000001';
  const router = Router();
  router.get('/cases/cica/:id/access', (req, res) => {
    if (req.params.id === FORBIDDEN_CASE) {
      return res.sendStatus(403);
    }
    return res.sendStatus(cases.has(req.params.id) ? 200 : 404);
  });
  router.use('/cases/CIC/:id/documents', (req, res, next) =>
    req.headers['x-postcode'] === EXISTING_CASE_POSTCODE ? next() : res.sendStatus(401)
  );
  router.get('/cases/CIC/:id/documents', (req, res) => {
    const document = {
      documentCategory: 'Tribunal direction',
      date: '2025-01-31',
      documentLink: {
        document_url: `http://mock-dm-store/documents/${DOCUMENT_ID}`,
        document_filename: 'direction.txt',
      },
    };
    res.json({
      cicaCaseResponse: cases.get(req.params.id),
      documentResponse: {
        latestCaseBundleDocuments: [],
        contactPartiesDocuments: [],
        orderAndDecisionDocuments: [{ document, downloaded: false }],
      },
    });
  });
  router.get('/cases/CIC/:id/documents/:documentId/download', (req, res) =>
    res.type('text/plain').set('original-file-name', 'direction.txt').send('A mock document')
  );
  return router;
};

/**
 * The equality questionnaire: returns the citizen to the app without asking anything. The short delay stands in for the
 * time a person takes. Without it the app, which redirects here before its session is saved, can lose the PCQ ID.
 */
const pcq = (): Router => {
  const router = Router();
  router.get('/service-endpoint', (req, res) => {
    setTimeout(() => res.redirect(String(req.query.returnUrl)), 300);
  });
  return router;
};

/** Lets tests see what the app sent, and start again from a clean state. */
const control = (): Router => {
  const router = Router();
  router.get('/calls', (req, res) => res.json(calls));
  router.get('/cases', (req, res) => res.json([...cases.values()]));
  router.post('/reset', (req, res) => {
    reset();
    res.sendStatus(204);
  });
  return router;
};

export const startMockServices = (port: number): void => {
  reset();
  const app = express();
  app.use(json(), urlencoded({ extended: false }));
  app.get(['/health', '/:service/health'], (req, res) => res.json({ status: 'UP' }));
  app.use('/idam', idam());
  app.use('/s2s', s2s());
  app.use('/ccd', ccd());
  app.use('/cdam', cdam());
  app.use('/case-api', caseApi());
  app.use('/pcq', pcq());
  app.use('/__mock', control());
  app.listen(port);
};
