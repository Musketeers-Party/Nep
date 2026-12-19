import { ApiCode, Endpoint, HttpMethod, ResponseKind } from "../types/api";
import { apiRequest, ApiError } from "../utils/api";
import { type UUID, type Picture } from "../types/shared";
import {
  GemLimits,
  type Coordinates,
  type CreateGem,
  type CreatedGem,
  type Fix,
  type Pin,
  type Rating,
  type RatingInput,
  type ReportInput,
  type ReportResult,
  type Unlocked,
} from "../types/gems";
import { uuid, picture } from "./sharedService";

function coordinates({ latitude, longitude }: Coordinates) {
  if (
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > GemLimits.maxLatitude ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > GemLimits.maxLongitude
  ) {
    throw new ApiError(null, ApiCode.InvalidInput, "Invalid coordinates.");
  }

  return { latitude, longitude };
}

function locationFix(fix: Fix) {
  if (
    !Number.isFinite(fix.accuracy_m) ||
    fix.accuracy_m < 0 ||
    !Number.isFinite(Date.parse(fix.captured_at))
  ) {
    throw new ApiError(
      null,
      ApiCode.InvalidInput,
      "A timestamped location with accuracy is required.",
    );
  }

  return {
    ...coordinates(fix),
    accuracy_m: fix.accuracy_m,
    captured_at: fix.captured_at,
  };
}

export class GemsApi {
  constructor(private readonly request = apiRequest) {}

  nearby(center: Coordinates) {
    return this.request<Pin[]>(Endpoint.Nearby, {
      method: HttpMethod.Post,
      json: coordinates(center),
    });
  }

  unlock(id: UUID, fix: Fix) {
    return this.request<Unlocked>(`${Endpoint.Gems}/${uuid(id)}/unlock`, {
      method: HttpMethod.Post,
      json: locationFix(fix),
    });
  }

  createGem({ request_id, fix, category, message, expires_at }: CreateGem) {
    const text = message.trim();
    if (
      !text ||
      text.includes("\0") ||
      Array.from(text).length > GemLimits.maxMessageLength
    )
      throw new ApiError(null, ApiCode.InvalidInput, "Invalid Gem message.");

    return this.request<CreatedGem>(Endpoint.Gems, {
      method: HttpMethod.Post,
      json: {
        request_id: uuid(request_id),
        fix: locationFix(fix),
        category,
        message: text,
        expires_at,
      },
    });
  }

  getGemImage(id: UUID) {
    return this.request<Blob>(`${Endpoint.Gems}/${uuid(id)}/image`, {
      responseType: ResponseKind.Image,
      cache: "no-store",
    });
  }

  putGemImage(id: UUID, file: Picture) {
    return this.request<void>(`${Endpoint.Gems}/${uuid(id)}/image`, {
      method: HttpMethod.Put,
      body: picture("image", file),
      responseType: ResponseKind.Empty,
    });
  }

  rate(id: UUID, { choice }: RatingInput) {
    return this.request<Rating>(`${Endpoint.Gems}/${uuid(id)}/rating`, {
      method: HttpMethod.Post,
      json: { choice },
    });
  }

  report(id: UUID, { reason }: ReportInput) {
    return this.request<ReportResult>(`${Endpoint.Gems}/${uuid(id)}/reports`, {
      method: HttpMethod.Post,
      json: { reason },
    });
  }
}

export const gemsApi = new GemsApi();
