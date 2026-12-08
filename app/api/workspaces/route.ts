import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import {
  buildWorkspaceFromRows,
  parseCsvToWorkspace,
  parseJsonToWorkspace,
  type SimpleTaskRow,
} from "@/lib/import/parser";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const MAX_BODY_BYTES = 1_000_000; // 1 MB safety limit

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { data, error } = await supabase
    .from("user_workspaces")
    .select("id, name, city, source_type, dataset, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(5);

  if (error) {
    return NextResponse.json({ workspaces: [], persisted: false });
  }

  return NextResponse.json({ workspaces: data ?? [], persisted: true });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sign in required to import or save a workspace." },
      { status: 401 }
    );
  }

  const rate = checkRateLimit(`ws-import:${user.id}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded. Please wait ${rate.retryAfterSeconds} seconds before importing again.`,
      },
      { status: 429 }
    );
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Payload exceeds 1 MB limit." },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;
  const sourceType =
    payload.sourceType === "csv_upload" ||
    payload.sourceType === "json_upload" ||
    payload.sourceType === "api_sync"
      ? payload.sourceType
      : "manual";
  const agencyName =
    typeof payload.agencyName === "string" ? payload.agencyName : "My Agency";
  const city = typeof payload.city === "string" ? payload.city : "Mumbai";

  const parsed =
    typeof payload.csvText === "string"
      ? parseCsvToWorkspace(payload.csvText, { agencyName, city })
      : typeof payload.jsonText === "string"
        ? parseJsonToWorkspace(payload.jsonText, { agencyName, city })
        : Array.isArray(payload.tasks)
          ? buildWorkspaceFromRows(payload.tasks as SimpleTaskRow[], {
              agencyName,
              city,
            })
          : {
              ok: false as const,
              error:
                'Provide "tasks" array, "csvText", or "jsonText" in the request body.',
            };

  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  let persisted = false;
  try {
    const { error } = await supabase.from("user_workspaces").insert({
      user_id: user.id,
      name: parsed.workspace.name,
      city: parsed.workspace.city,
      source_type: sourceType,
      dataset: parsed.workspace,
    });
    persisted = !error;
  } catch {
    persisted = false;
  }

  return NextResponse.json({
    workspace: parsed.workspace,
    warnings: parsed.warnings,
    persisted,
  });
}
