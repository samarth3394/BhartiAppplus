"use strict";

const MAX_BREADCRUMBS = 50;

class BrexalNodeClient {
  constructor(opts = {}) {
    this.apiKey = opts.apiKey || "";
    this.endpoint = (opts.endpoint || "http://localhost:5000").replace(/\/+$/, "");
    this.environment = opts.environment || "development";
    this.release = opts.release || null;
    this.branch = opts.branch || null;
    this.commitSha = opts.commitSha || null;
    this.batchSize = Math.min(Math.max(opts.batchSize || 10, 1), 100);
    this.flushIntervalMs = opts.flushIntervalMs || 2000;
    this.timeoutMs = opts.timeoutMs || 5000;
    this.maxRetries = opts.maxRetries || 3;
    this.queue = [];
    this.breadcrumbs = [];
    this.user = {};
    this.timer = setInterval(() => this.flush(), this.flushIntervalMs);
    if (this.timer.unref) this.timer.unref();
  }

  addBreadcrumb(category, message, data = {}) {
    this.breadcrumbs.push({
      category,
      message,
      data,
      timestamp: new Date().toISOString(),
    });
    if (this.breadcrumbs.length > MAX_BREADCRUMBS) {
      this.breadcrumbs.shift();
    }
  }

  setUser({ id = null, email = null } = {}) {
    this.user = { id, email };
  }

  enqueue(event) {
    if (this.queue.length >= 500) this.queue.shift();
    this.queue.push(event);
    if (this.queue.length >= this.batchSize) {
      this.flush();
    }
  }

  captureException(err, ctx = {}) {
    const errorObj = err instanceof Error ? err : new Error(String(err));
    const event = {
      message: `${errorObj.name}: ${errorObj.message}`,
      stack: errorObj.stack || "",
      level: ctx.level || "error",
      severity: ctx.severity || "high",
      status_code: ctx.statusCode || 500,
      url: ctx.url || "",
      http_method: ctx.method || null,
      route: ctx.route || ctx.url || null,
      user_id: ctx.userId || this.user.id || null,
      user_email: ctx.userEmail || this.user.email || null,
      db_query: ctx.dbQuery || null,
      breadcrumbs: this.breadcrumbs.slice(-25),
      environment: this.environment,
      release: this.release,
      branch: this.branch,
      commit_sha: this.commitSha,
      timestamp: new Date().toISOString(),
      metadata: ctx.extra || {},
    };
    this.enqueue(event);
    return event;
  }

  async flush() {
    if (!this.queue.length) return;
    const batch = this.queue.splice(0, this.batchSize);
    const url = `${this.endpoint}/api/ingest/errors/batch`;
    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Nexvora-Key": this.apiKey,
          },
          body: JSON.stringify({ errors: batch }),
          signal: controller.signal,
        });
        clearTimeout(timeout);
        if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
          return;
        }
      } catch {
        clearTimeout(timeout);
      }
      await new Promise((r) => setTimeout(r, Math.min(2 ** attempt * 500, 4000)));
    }
  }

  async uploadSourceMap({ release, filename, mapContent }) {
    const res = await fetch(`${this.endpoint}/api/ingest/sourcemaps`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Nexvora-Key": this.apiKey,
      },
      body: JSON.stringify({
        release: release || this.release || "default",
        filename,
        map_content: typeof mapContent === "string" ? mapContent : JSON.stringify(mapContent),
      }),
    });
    return res.json();
  }

  expressRequestMiddleware() {
    return (req, _res, next) => {
      this.addBreadcrumb("http", `${req.method} ${req.originalUrl || req.url}`);
      next();
    };
  }

  expressErrorHandler() {
    return (err, req, _res, next) => {
      this.captureException(err, {
        method: req.method,
        url: req.originalUrl || req.url,
        route: req.route ? req.route.path : req.originalUrl || req.url,
        statusCode: err.status || err.statusCode || 500,
      });
      next(err);
    };
  }
}

let globalClient = null;

function init(opts = {}) {
  globalClient = new BrexalNodeClient(opts);
  if (opts.autoCapture !== false) {
    process.on("uncaughtException", (err) => {
      globalClient.captureException(err);
      globalClient.flush();
    });
    process.on("unhandledRejection", (reason) => {
      globalClient.captureException(reason instanceof Error ? reason : new Error(String(reason)));
      globalClient.flush();
    });
  }
  return globalClient;
}

module.exports = {
  BrexalNodeClient,
  init,
  addBreadcrumb: (c, m, d) => globalClient && globalClient.addBreadcrumb(c, m, d),
  setUser: (u) => globalClient && globalClient.setUser(u),
  captureException: (e, ctx) => globalClient && globalClient.captureException(e, ctx),
  flush: () => globalClient && globalClient.flush(),
  uploadSourceMap: (args) => globalClient && globalClient.uploadSourceMap(args),
  expressRequestMiddleware: () =>
    globalClient ? globalClient.expressRequestMiddleware() : (_req, _res, next) => next(),
  expressErrorHandler: () =>
    globalClient ? globalClient.expressErrorHandler() : (err, _req, _res, next) => next(err),
};
