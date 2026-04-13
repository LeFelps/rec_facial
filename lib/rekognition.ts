import {
  RekognitionClient,
  SearchFacesByImageCommand,
} from "@aws-sdk/client-rekognition";

const DEFAULT_FACE_MATCH_THRESHOLD = 95;
const DEFAULT_MAX_FACES = 1;

type RekognitionConfig = {
  client: RekognitionClient;
  collectionId: string;
  faceMatchThreshold: number;
  maxFaces: number;
};

let rekognitionClient: RekognitionClient | null = null;

function parseNumber(value: string | undefined, fallback: number) {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function getClient() {
  if (!rekognitionClient) {
    rekognitionClient = new RekognitionClient({
      region: process.env.AWS_REGION,
    });
  }

  return rekognitionClient;
}

export function getRekognitionConfig(): RekognitionConfig {
  const collectionId = process.env.AWS_REKOGNITION_COLLECTION_ID;

  if (!process.env.AWS_REGION) {
    throw new Error("Missing AWS_REGION.");
  }

  if (!collectionId) {
    throw new Error("Missing AWS_REKOGNITION_COLLECTION_ID.");
  }

  return {
    client: getClient(),
    collectionId,
    faceMatchThreshold: parseNumber(
      process.env.AWS_REKOGNITION_FACE_MATCH_THRESHOLD,
      DEFAULT_FACE_MATCH_THRESHOLD,
    ),
    maxFaces: parseNumber(
      process.env.AWS_REKOGNITION_MAX_FACES,
      DEFAULT_MAX_FACES,
    ),
  };
}

export async function searchFacesByImage(imageBytes: Uint8Array) {
  const { client, collectionId, faceMatchThreshold, maxFaces } =
    getRekognitionConfig();

  const response = await client.send(
    new SearchFacesByImageCommand({
      CollectionId: collectionId,
      FaceMatchThreshold: faceMatchThreshold,
      MaxFaces: maxFaces,
      QualityFilter: "HIGH",
      Image: {
        Bytes: imageBytes,
      },
    }),
  );

  return {
    collectionId,
    faceMatchThreshold,
    maxFaces,
    response,
  };
}
