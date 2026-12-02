export interface AuthResult {
  idToken: string;
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

export class CognitoError extends Error {
  readonly status: number;
  readonly code: string;
  readonly needsConfirmation: boolean;

  constructor(
    code: string,
    message: string,
    status = 400,
    needsConfirmation = false,
  ) {
    super(message);
    this.name = "CognitoError";
    this.code = code;
    this.status = status;
    this.needsConfirmation = needsConfirmation;
  }
}

interface CognitoConfig {
  region: string;
  clientId: string;
}

function config(): CognitoConfig {
  const region = process.env.COGNITO_REGION;
  const clientId = process.env.COGNITO_CLIENT_ID;
  if (!region || !clientId) {
    throw new CognitoError(
      "AUTH_NOT_CONFIGURED",
      "Authentication is not configured. Set COGNITO_REGION and COGNITO_CLIENT_ID.",
      503,
    );
  }
  return { region, clientId };
}

const FRIENDLY_MESSAGES: Record<string, string> = {
  NotAuthorizedException: "That email and password do not match an account.",
  UserNotConfirmedException: "This account still needs email confirmation.",
  UsernameExistsException: "An account with that email already exists. Try signing in.",
  CodeMismatchException: "That confirmation code is not correct.",
  ExpiredCodeException: "That confirmation code has expired. Sign up again to get a new one.",
  InvalidPasswordException: "That password does not meet the account requirements.",
  LimitExceededException: "Too many attempts. Wait a moment and try again.",
  TooManyRequestsException: "Too many attempts. Wait a moment and try again.",
  InvalidParameterException: "Check the details you entered and try again.",
};

function statusFor(code: string): number {
  switch (code) {
    case "NotAuthorizedException":
      return 401;
    case "UserNotConfirmedException":
      return 403;
    case "UsernameExistsException":
      return 409;
    case "LimitExceededException":
    case "TooManyRequestsException":
      return 429;
    default:
      return 400;
  }
}

async function cognitoRequest<T>(target: string, body: Record<string, unknown>): Promise<T> {
  const { region } = config();

  const response = await fetch(`https://cognito-idp.${region}.amazonaws.com/`, {
    method: "POST",
    headers: {
      "content-type": "application/x-amz-json-1.1",
      "x-amz-target": `AWSCognitoIdentityProviderService.${target}`,
    },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    let code = "CognitoError";
    let message = "Authentication failed. Try again.";
    try {
      const payload = (await response.json()) as { __type?: string; message?: string };
      if (payload.__type) code = payload.__type.split("#").pop() ?? code;
      if (payload.message) message = FRIENDLY_MESSAGES[code] ?? payload.message;
    } catch {
      // Keep generic message for non-JSON failures.
    }

    throw new CognitoError(
      code,
      FRIENDLY_MESSAGES[code] ?? message,
      statusFor(code),
      code === "UserNotConfirmedException",
    );
  }

  return (await response.json()) as T;
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const { clientId } = config();
  const result = await cognitoRequest<{
    AuthenticationResult?: {
      IdToken?: string;
      AccessToken?: string;
      RefreshToken?: string;
      ExpiresIn?: number;
    };
  }>("InitiateAuth", {
    AuthFlow: "USER_PASSWORD_AUTH",
    ClientId: clientId,
    AuthParameters: {
      USERNAME: email,
      PASSWORD: password,
    },
  });

  const auth = result.AuthenticationResult;
  if (!auth?.IdToken || !auth.AccessToken) {
    throw new CognitoError("AUTH_FAILED", "Could not complete sign in. Try again.", 502);
  }

  return {
    idToken: auth.IdToken,
    accessToken: auth.AccessToken,
    refreshToken: auth.RefreshToken,
    expiresIn: auth.ExpiresIn ?? 3600,
  };
}

export async function signup(
  email: string,
  password: string,
  name: string,
): Promise<{ userConfirmed: boolean }> {
  const { clientId } = config();
  const result = await cognitoRequest<{ UserConfirmed?: boolean }>("SignUp", {
    ClientId: clientId,
    Username: email,
    Password: password,
    UserAttributes: [
      { Name: "email", Value: email },
      { Name: "name", Value: name },
    ],
  });

  return { userConfirmed: result.UserConfirmed === true };
}

export async function confirmSignup(email: string, code: string): Promise<void> {
  const { clientId } = config();
  await cognitoRequest<Record<string, unknown>>("ConfirmSignUp", {
    ClientId: clientId,
    Username: email,
    ConfirmationCode: code.trim(),
  });
}
