import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAuth } from "@/lib/auth";
import LoginPage from "./login-page";

export default async function Page() {
  const auth = await verifyAuth({ cookies: await cookies() }, { allowPending: true });
  if (auth.ok) redirect(auth.user.must_change_password ? "/dashboard/change-password" : "/dashboard");
  return <LoginPage />;
}
