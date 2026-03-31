import { ManagementClient } from "auth0";

let managementClient: ManagementClient | null = null;

function getManagementClient(): ManagementClient {
  if (!managementClient) {
    const domain = process.env.AUTH0_DOMAIN;
    const clientId = process.env.AUTH0_CLIENT_ID;
    const clientSecret = process.env.AUTH0_CLIENT_SECRET;

    if (!domain || !clientId || !clientSecret) {
      throw new Error("Auth0 Management API credentials not configured");
    }

    managementClient = new ManagementClient({
      domain,
      clientId,
      clientSecret,
    });
  }
  return managementClient;
}

export async function getAuth0UserByEmail(email: string): Promise<{ user_id: string } | null> {
  const client = getManagementClient();
  const response = await client.users.list({ q: `email:"${email}"`, search_engine: "v3" });
  const users = response.data;
  if (users && users.length > 0) {
    return { user_id: users[0].user_id! };
  }
  return null;
}

export async function createAuth0User(params: {
  email: string;
  password: string;
  name: string;
  connection?: string;
}): Promise<{ user_id: string }> {
  const client = getManagementClient();
  const response = await client.users.create({
    email: params.email,
    password: params.password,
    name: params.name,
    connection: params.connection || "Username-Password-Authentication",
    email_verified: true,
  });
  const userId = response.data?.user_id || (response as any).user_id;
  if (!userId) {
    throw new Error("Auth0 did not return a user_id");
  }
  return { user_id: userId };
}

export function extractAuth0ErrorMessage(error: any): string {
  const msg =
    error?.message ||
    error?.error_description ||
    error?.body?.message ||
    error?.body?.error_description ||
    error?.response?.data?.message ||
    error?.response?.data?.error_description ||
    "";

  if (/password/i.test(msg) || /PasswordStrengthError/i.test(msg) || /policy/i.test(msg)) {
    if (/at least/i.test(msg)) return msg;
    return "Password must include at least one uppercase letter, one lowercase letter, one number, and one special character, and be at least 8 characters long.";
  }

  if (msg) return msg;
  return "";
}

export async function deleteAuth0User(auth0UserId: string): Promise<void> {
  const client = getManagementClient();
  await client.users.delete({ id: auth0UserId });
}

export async function updateAuth0UserPassword(auth0UserId: string, newPassword: string): Promise<void> {
  const client = getManagementClient();
  await client.users.update(
    auth0UserId,
    { password: newPassword, connection: "Username-Password-Authentication" },
  );
}
