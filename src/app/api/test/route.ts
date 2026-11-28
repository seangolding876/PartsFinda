// import { NextResponse } from "next/server";
// import { rateLimit } from "@/lib/rateLimit";

// export async function GET(request: Request) {
//   const ip =
//     request.headers.get("x-forwarded-for") ||
//     (request as any).socket?.remoteAddress ||
//     "unknown";

//   const allowed = await rateLimit(ip, 50, 60); // 50 req / minute

//   if (!allowed) {
//     return NextResponse.json(
//       { error: "Too many requests, try again later." },
//       { status: 429 }
//     );
//   }

//   return NextResponse.json({ success: true });
// }

// import { NextRequest } from "next/server";
// import { rateLimitByIP } from "@/lib/rateLimit";

// export async function GET(req: NextRequest) {
//   const rl = await rateLimitByIP(req, 3, 60); // limit=3, 60s
//   if (!rl.allowed) {
//     return Response.json(
//       { error: "Too many requests", retryAfter: rl.retryAfter },
//       { status: 429, headers: { "Retry-After": String(rl.retryAfter) } }
//     );
//   }
//   return Response.json({ ok: true, remaining: rl.remaining });
// }