import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { query } from "./db";
import bcrypt from "bcryptjs";

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials) {
        console.log("🔐 NextAuth authorize called for:", credentials?.email);
        
        if (!credentials?.email || !credentials?.password) {
          console.log("❌ Missing credentials");
          return null;
        }

        try {
          const result = await query(
            `SELECT id, email, username, full_name, password 
             FROM users 
             WHERE email = $1`,
            [credentials.email]
          );

          const user = result.rows[0];
          
          if (!user) {
            console.log("❌ User not found in database");
            return null;
          }

          console.log("✅ User found in DB:", {
            id: user.id,
            email: user.email,
            username: user.username,
            full_name: user.full_name
          });

          const isValid = await bcrypt.compare(credentials.password, user.password);
          
          if (!isValid) {
            console.log("❌ Invalid password");
            return null;
          }

          console.log("✅ Password verified, returning user data");
          
          return {
            id: user.id.toString(),
            email: user.email,
            name: user.full_name || user.username,
            username: user.username,
            full_name: user.full_name,
          };
        } catch (error) {
          console.error("❌ Auth database error:", error);
          return null;
        }
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user, account, profile, trigger }: any) {
      console.log("🔄 JWT callback triggered");
      console.log("📊 User from authorize:", user ? "Yes" : "No");
      
      if (user) {
        console.log("✅ Adding user data to JWT token:", {
          id: user.id,
          username: user.username,
          full_name: user.full_name
        });
        
        token.id = user.id;
        token.username = user.username;
        token.full_name = user.full_name;
        token.sub = user.id;
      }
      
      return token;
    },

    async session({ session, token, user }: any) {
      console.log("🔄 Session callback triggered");
      
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.username = token.username as string;
        session.user.full_name = token.full_name as string;
        session.user.name = token.full_name as string || token.name as string;
        session.user.email = token.email as string;
        
        console.log("✅ Final session object:", session.user);
      }
      
      return session;
    },
  },

  pages: {
    signIn: "/auth/signin",
    error: "/auth/error",
    signOut: "/auth/signout",
  },

  session: {
    strategy: "jwt" as const,
    maxAge: 30 * 24 * 60 * 60,
  },

  secret: process.env.NEXTAUTH_SECRET,
  
  debug: process.env.NODE_ENV === "development",
};

// Export the handler for API route
const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };

// Export authOptions for getServerSession
export default authOptions;