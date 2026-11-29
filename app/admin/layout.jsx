export const metadata = { title: "Samvad Admin", robots: { index: false, follow: false } };

export default function AdminLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
