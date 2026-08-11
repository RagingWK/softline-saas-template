import { healthHandler } from "@/lib/softline-integration/handlers";

export async function GET(request: Request) {
  return healthHandler(request);
}
