import "./globals.css";
import Snowfall from "@/components/Snowfall";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getCurrentSessionContext } from "@/lib/auth";

export const metadata = {
  title: "SECRET SANTA 2026 | The Magic of Giving Starts Here",
  description:
    "Join our Secret Santa 2026 gift exchange platform with secure matching, personal wishlists, and an interactive spinning wheel reveal.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }) {
  const session = await getCurrentSessionContext();

  return (
    <html lang="en">
      <body className="min-h-screen bg-christmas-night text-snow antialiased flex flex-col relative selection:bg-gold-400 selection:text-pine-950">
        <Snowfall />
        <Navbar
          user={session.user ? { id: session.user.id, email: session.user.email } : null}
          participantName={session.participant?.name || null}
          isAdmin={session.isAdmin}
        />
        <main className="flex-1 relative z-10">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
