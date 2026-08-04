import "./globals.css";

export const metadata = {
  title: "Nourish — Daily Nutrition Tracker",
  description: "A simple, focused way to track meals and daily nutrition goals.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
