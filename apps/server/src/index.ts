import { createContext } from "@habitutor/api/context";
import { checkHealth } from "@habitutor/api/health";
import { startPtnTourJobs, startTransactionReconciliationJob } from "@habitutor/api/jobs";
import { appRouter } from "@habitutor/api/routers/index";
import { isAdminRole } from "@habitutor/shared/auth-domain";
import { logger } from "@habitutor/shared/logger";
import { auth } from "@habitutor/auth";
import { formDataToJsonMiddleware } from "./form-data-converter";
import { experimental_ArkTypeToJsonSchemaConverter as ArkTypeToJsonSchemaConverter } from "@orpc/arktype";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { OpenAPIReferencePlugin } from "@orpc/openapi/plugins";
import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger as honoLogger } from "hono/logger";

const app = new Hono();

app.use(honoLogger());
app.use(
  "/*",
  cors({
    origin: [
      process.env.CORS_ORIGIN || "http://localhost:3000",
      "http://localhost:3000",
      "https://habitutor.id",
      "https://api.habitutor.id",
    ],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

// Dipasang sebelum middleware sesi supaya pengecekan tidak ikut membaca sesi pengguna.
app.get("/health", async (c) => {
  const { ok } = await checkHealth();
  c.header("Cache-Control", "no-store");
  return c.json({ status: ok ? "ok" : "error" }, ok ? 200 : 503);
});

app.on(["POST", "GET"], "/api/auth/*", (c) => auth.handler(c.req.raw));

app.use("/api-reference/*", async (c, next) => {
  // The Midtrans webhook must stay publicly reachable at its legacy URL; it
  // is authenticated by its SHA-512 signature instead of an admin session.
  if (c.req.path === "/api-reference/transactions/notification") {
    return next();
  }

  const context = await createContext({ context: c });

  if (!context.session?.user) {
    return c.json({ error: "Unauthorized - Authentication required" }, 401);
  }

  if (!isAdminRole(context.session.user.role)) {
    return c.json({ error: "Forbidden - Admin access required" }, 403);
  }

  await next();
});

export const apiHandler = new OpenAPIHandler(appRouter, {
  plugins: [
    new OpenAPIReferencePlugin({
      schemaConverters: [new ArkTypeToJsonSchemaConverter()],
    }),
  ],
  interceptors: [
    onError((error) => {
      logger.error(error instanceof Error ? error : String(error));
    }),
  ],
});

export const rpcHandler = new RPCHandler(appRouter, {
  interceptors: [
    onError((error) => {
      logger.error(error instanceof Error ? error : String(error));
    }),
  ],
});

app.use("/*", async (c, next) => {
  const context = await createContext({ context: c });
  let req = c.req.raw;

  // Keep the payment webhook outside auth/RPC-looking URLs. The legacy
  // /api-reference/transactions/notification endpoint remains available.
  if (c.req.path === "/webhooks/midtrans") {
    const url = new URL(req.url);
    url.pathname = "/api-reference/transactions/notification";
    req = new Request(url, req);
  }

  // Try to convert form-data to JSON if applicable
  const convertedRequest = await formDataToJsonMiddleware(req);
  if (convertedRequest) {
    req = convertedRequest;
  }

  const rpcResult = await rpcHandler.handle(req, {
    prefix: "/rpc",
    context: context,
  });

  if (rpcResult.matched) {
    return c.newResponse(rpcResult.response.body, rpcResult.response);
  }

  const apiResult = await apiHandler.handle(req, {
    prefix: "/api-reference",
    context: context,
  });

  if (apiResult.matched) {
    return c.newResponse(apiResult.response.body, apiResult.response);
  }

  await next();
});

app.get("/", (c) => {
  return c.text("OK");
});

if (process.env.NODE_ENV !== "test") {
  startTransactionReconciliationJob();
  startPtnTourJobs();
}

export function normalizeForwardedRequest(req: Request) {
  const url = new URL(req.url);
  if (req.headers.get("x-forwarded-proto") === "https") {
    url.protocol = "https:";
  }
  return new Request(url, req);
}

export default {
  port: process.env.PORT || 3001,
  fetch: (req: Request) => {
    return app.fetch(normalizeForwardedRequest(req));
  },
};
