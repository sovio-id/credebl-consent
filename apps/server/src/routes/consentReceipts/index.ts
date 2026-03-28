import { OpenAPIHono } from "@hono/zod-openapi";
import { createConsentReceiptRoute, deleteConsentReceiptRoute, getAllConsentReceiptsRoute, getConsentReceiptRoute, verifyConsentReceiptRoute, withdrawConsentReceiptRoute } from "./routes";
import { requireAdminAccess } from "@/auth";
import { createConsentReceiptHandler, deleteConsentReceiptHandler, getAllConsentReceiptsHandler, getConsentReceiptHandler, verifyConsentReceiptHandler, withdrawConsentHandler } from "./handler";
import { HTTPException } from "hono/http-exception";

const app = new OpenAPIHono();

async function requireAdminOrClientCredentials(c: any, next: any) {
    const user = c.get("user");
    if (!user) {
        throw new HTTPException(401, { message: "Authentication required" });
    }
    const isClientCredentials = !!user.rawPayload?.client_id && !user.rawPayload?.resource_access;
    if (isClientCredentials) {
        return next();
    }
    return requireAdminAccess(c, next);
}

app.use(createConsentReceiptRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "POST") return requireAdminOrClientCredentials(c, next);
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

// app.use(withdrawConsentReceiptRoute.getRoutingPath(), async (c, next) => {
//     if (c.req.method === "POST") return requireAdminOrClientCredentials(c, next);
//     await next();
// })
// app.openapi(withdrawConsentReceiptRoute, withdrawConsentHandler)

// app.use(verifyConsentReceiptRoute.getRoutingPath(), async (c, next) => {
//     if (c.req.method === "POST") return requireAdminAccess(c, next);
//     await next();
// });
// app.openapi(verifyConsentReceiptRoute, verifyConsentReceiptHandler)

export default app;