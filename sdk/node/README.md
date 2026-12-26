# brexal-node

Official Node.js & TypeScript SDK for **BREXAL** error tracking and monitoring.

## Install

```bash
npm install brexal-node
```

## Quick Start (Express)

```js
const brexal = require("brexal-node");
const express = require("express");

brexal.init({
  apiKey: process.env.BREXAL_API_KEY,
  endpoint: process.env.BREXAL_ENDPOINT || "http://localhost:5000",
  environment: process.env.NODE_ENV || "development",
  release: "1.0.0",
});

const app = express();
app.use(brexal.expressRequestMiddleware());

// your routes...

app.use(brexal.expressErrorHandler());
```

## Features

- Background batching to `/api/ingest/errors/batch`
- Automatic retries and timeouts
- `uncaughtException` & `unhandledRejection` hooks
- Request context & breadcrumbs (`addBreadcrumb`, `setUser`)
- JS/TS source-map uploads (`uploadSourceMap`)
