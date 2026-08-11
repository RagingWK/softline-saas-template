import { ssoHandler } from "@/lib/softline-integration/handlers";

export async function GET(request: Request) {
  return ssoHandler(request);
}
