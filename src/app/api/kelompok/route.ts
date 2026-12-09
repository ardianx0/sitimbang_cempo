import { NextResponse } from "next/server";
import { route } from "@/lib/api-handler";
import { buatKelompok, listKelompok } from "@/server/services/kelompok";
import { kelompokSchema } from "@/server/validators";

export const GET = route(async () => listKelompok());
export const POST = route(async ({ req }) => NextResponse.json(await buatKelompok(kelompokSchema.parse(await req.json())), { status: 201 }));
