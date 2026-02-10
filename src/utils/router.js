const url = require('url');
const { parseBody, getRawBody, sendError, sendJSON } = require('./responseHelper');

/**
 * Converts a pattern like /facilities/:id and path /facilities/123 to { id: '123' }.
 * Returns null if path does not match pattern.
 */
function extractPathParams(pattern, path) {
  const patternSegments = pattern.split('/').filter(Boolean);
  const pathSegments = path.split('/').filter(Boolean);
  if (patternSegments.length !== pathSegments.length) return null;
  const params = {};
  for (let i = 0; i < patternSegments.length; i++) {
    const p = patternSegments[i];
    const v = pathSegments[i];
    if (p.startsWith(':')) {
      params[p.slice(1)] = v;
    } else if (p !== v) {
      return null;
    }
  }
  return params;
}

class Router {
  constructor() {
    this.routes = {
      GET: new Map(),
      POST: new Map(),
      PUT: new Map(),
      DELETE: new Map(),
      PATCH: new Map(),
    };
  }

  _add(method, path, ...handlers) {
    if (handlers.length === 0) return;
    this.routes[method].set(path, handlers);
  }

  get(path, ...handlers) {
    this._add('GET', path, ...handlers);
  }

  post(path, ...handlers) {
    this._add('POST', path, ...handlers);
  }

  put(path, ...handlers) {
    this._add('PUT', path, ...handlers);
  }

  delete(path, ...handlers) {
    this._add('DELETE', path, ...handlers);
  }

  patch(path, ...handlers) {
    this._add('PATCH', path, ...handlers);
  }

  async handle(req, res) {
    const parsed = url.parse(req.url || '', true);
    const pathname = parsed.pathname || '/';
    const query = parsed.query || {};

    req.pathname = pathname;
    req.query = query;

    const method = req.method || 'GET';
    const methodRoutes = this.routes[method];
    if (!methodRoutes) {
      sendError(res, 404, 'Not Found');
      return;
    }

    if (['POST', 'PUT', 'PATCH'].includes(method)) {
      const contentType = (req.headers['content-type'] || '').toLowerCase();
      if (pathname === '/api/webhooks/stripe') {
        try {
          req.rawBody = await getRawBody(req);
        } catch (err) {
          sendError(res, 400, 'Invalid body');
          return;
        }
      } else if (contentType.includes('multipart/form-data')) {
        req.body = {};
      } else {
        try {
          req.body = await parseBody(req);
        } catch (err) {
          sendError(res, 400, 'Invalid JSON body');
          return;
        }
      }
    }

    for (const [pattern, handlers] of methodRoutes) {
      const params = extractPathParams(pattern, pathname);
      if (params === null) continue;
      req.params = params;
      const chain = Array.isArray(handlers) ? handlers : [handlers];
      const run = (i) => {
        if (res.writableEnded) return Promise.resolve();
        if (i >= chain.length) return Promise.resolve();
        const h = chain[i];
        if (i === chain.length - 1) {
          return Promise.resolve(h(req, res, params, query));
        }
        return new Promise((resolve, reject) => {
          const next = (err) => {
            if (err) return reject(err);
            run(i + 1).then(resolve).catch(reject);
          };
          try {
            const out = h(req, res, next);
            if (out && typeof out.then === 'function') out.catch(reject);
          } catch (e) {
            reject(e);
          }
        });
      };
      try {
        await run(0);
        if (!res.writableEnded) sendError(res, 500, 'Internal Server Error');
      } catch (err) {
        if (!res.writableEnded) sendError(res, 500, err.message || 'Internal Server Error');
      }
      return;
    }

    sendJSON(res, 404, {
      success: false,
      error: 'Not Found',
      method: req.method,
      path: pathname,
      hint: 'Check API_ENDPOINTS.md for valid routes. Use exact path (no trailing slash).',
    });
  }
}

module.exports = new Router();
