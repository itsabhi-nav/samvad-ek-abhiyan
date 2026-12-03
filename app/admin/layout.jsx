import "./admin.css";

export const metadata = {
  title: "Samvad Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
