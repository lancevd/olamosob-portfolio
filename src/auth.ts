import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authorize } from "@/lib/auth/credentials";

export const { handlers, auth } = NextAuth({
  trustHost: true,
  pages: { signIn: "/dashboard/login", error: "/dashboard/login" },
  session: { strategy: "jwt", maxAge: 8 * 3600 },
  providers: [Credentials({
    credentials: { email: { type: "email" }, password: { type: "password" } },
    authorize: (input, request) => authorize(input, request.headers),
  })],
  logger: {
    error(error) {
      if (error.name !== "CredentialsSignin") console.error("Authentication failed", error.name);
    },
  },
});
