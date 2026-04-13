import { Buffer } from "node:buffer";
import { NextResponse } from "next/server";
import { searchFacesByImage } from "~/lib/rekognition";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SearchRequestBody = {
  imageDataUrl?: string;
};

function badRequest(message: string, code: string) {
  return NextResponse.json({ error: message, code }, { status: 400 });
}

function getBase64Payload(imageDataUrl: string) {
  const match = imageDataUrl.match(/^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/);
  return match?.[1] ?? null;
}

export async function POST(request: Request) {
  let body: SearchRequestBody;

  try {
    body = await request.json();
  } catch {
    return badRequest("Request body must be valid JSON.", "invalid_json");
  }

  if (!body.imageDataUrl) {
    return badRequest("imageDataUrl is required.", "missing_image");
  }

  const base64Payload = getBase64Payload(body.imageDataUrl);

  if (!base64Payload) {
    return badRequest(
      "imageDataUrl must be a base64-encoded image data URL.",
      "invalid_image_data_url",
    );
  }

  try {
    const imageBytes = Uint8Array.from(Buffer.from(base64Payload, "base64"));
    const { collectionId, faceMatchThreshold, response } =
      await searchFacesByImage(imageBytes);

    const topMatch = response.FaceMatches?.[0];

    return NextResponse.json({
      known: Boolean(topMatch),
      collectionId,
      faceMatchThreshold,
      searchedFaceConfidence: response.SearchedFaceConfidence ?? null,
      match: topMatch
        ? {
            similarity: topMatch.Similarity ?? null,
            faceId: topMatch.Face?.FaceId ?? null,
            externalImageId: topMatch.Face?.ExternalImageId ?? null,
            confidence: topMatch.Face?.Confidence ?? null,
          }
        : null,
    });
  } catch (error) {
    if (error instanceof Error) {
      const isMissingConfiguration = error.message.startsWith("Missing ");
      const code = isMissingConfiguration ? "missing_configuration" : error.name;

      const status =
        code === "InvalidParameterException"
          ? 422
          : code === "ResourceNotFoundException" ||
              code === "AccessDeniedException" ||
              code === "missing_configuration"
            ? 500
            : 502;

      return NextResponse.json(
        {
          error: error.message,
          code,
        },
        { status },
      );
    }

    return NextResponse.json(
      {
        error: "Unknown Rekognition error.",
        code: "rekognition_error",
      },
      { status: 502 },
    );
  }
}
