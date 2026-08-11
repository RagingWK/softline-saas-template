import { subscriptionStatusHandler } from "@/lib/softline-integration/handlers";

export async function POST(request: Request) {
  return subscriptionStatusHandler(request);
}
