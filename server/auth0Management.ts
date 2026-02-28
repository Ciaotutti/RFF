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
  const response = await client.users.create({
    email: params.email,
    password: params.password,
    name: params.name,
    connection: params.connection || "Username-Password-Authentication",
    email_verified: true,
  });
  console.log("Auth0 create user response keys:", JSON.stringify(Object.keys(response)));
  console.log("Auth0 create user response.data:", JSON.stringify(response.data));
  const userId = response.data?.user_id || (response as any).user_id;
  if (!userId) {
    throw new Error("Auth0 did not return a user_id");
  }
  return { user_id: userId };
}
