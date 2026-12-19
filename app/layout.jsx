import "./style.css";
export const metadata = { title: "Pico · School wallet" };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
