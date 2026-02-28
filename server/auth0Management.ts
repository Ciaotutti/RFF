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

export async function createAuth0User(params: {
  email: string;
  password: string;
  name: string;
  connection?: string;
}): Promise<{ user_id: string }> {
  const client = getManagementClient();
  const user = await client.users.create({
    email: params.email,
    password: params.password,
    name: params.name,
    connection: params.connection || "Username-Password-Authentication",
    email_verified: true,
  });
  return { user_id: user.data.user_id! };
}
