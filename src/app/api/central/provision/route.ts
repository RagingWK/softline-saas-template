import { provisionHandler } from "@/lib/softline-integration/handlers";

export async function POST(request: Request) {
  return provisionHandler(request);
}
