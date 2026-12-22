/** An error whose message is safe and useful to show to people. */
export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const TRYON_MESSAGES = {
  PERSON_PHOTO_REJECTED: "We couldn't use this photo. Try a clear, full-body photo with only you in it.",
  IMAGE_REJECTED: "We couldn't use one of these pictures. Please try a different one.",
  GARMENT_REJECTED: "We couldn't read this outfit. Try a clear photo on a plain background.",
  UNSUPPORTED_IMAGE: "Please use a JPEG or PNG photo.",
  IMAGE_TOO_LARGE: "This photo is too large. Please try another one.",
  RATE_LIMITED: "Lots of looks are being made. Please try again in a minute.",
  INSUFFICIENT_CREDITS: "New looks are paused right now. You can still view and vote.",
  TRYON_TIMEOUT: "This took too long, so we stopped it. Please try again.",
};
export const tryonMessage = (code) => TRYON_MESSAGES[code] || "This one didn't work. Nothing was used up. Please try again.";
