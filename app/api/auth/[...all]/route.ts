import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/better-auth";

// Better Auth's own endpoints, including the Google callback.
export const { GET, POST } = toNextJsHandler(auth);
