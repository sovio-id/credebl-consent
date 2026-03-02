import { OpenAPIHono } from "@hono/zod-openapi";
import { createConsentReceiptRoute, deleteConsentReceiptRoute, getAllConsentReceiptsRoute, getConsentReceiptRoute } from "./routes";
import { requireAdminAccess } from "@/auth";
import { createConsentReceiptHandler, deleteConsentReceiptHandler, getAllConsentReceiptsHandler, getConsentReceiptHandler } from "./handler";

const app = new OpenAPIHono();


app.use(createConsentReceiptRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "POST") return requireAdminAccess(c, next);
    await next();
});
app.openapi(createConsentReceiptRoute,createConsentReceiptHandler);

app.use(getConsentReceiptRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "GET") return requireAdminAccess(c, next);
    await next();
});
app.openapi(getConsentReceiptRoute, getConsentReceiptHandler);

app.use(getAllConsentReceiptsRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "GET") return requireAdminAccess(c, next);
    await next();
});
app.openapi(getAllConsentReceiptsRoute, getAllConsentReceiptsHandler);

app.use(deleteConsentReceiptRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "DELETE") return requireAdminAccess(c, next);
    await next();
});
app.openapi(deleteConsentReceiptRoute, deleteConsentReceiptHandler);

export default app;