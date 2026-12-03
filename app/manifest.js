export default function manifest() {
  return {
    name: "Samvad – Ek Abhiyaan",
    short_name: "Samvad",
    description:
      "An independent quarterly magazine and platform on the Constitution, public policy and rural India.",
    start_url: "/en",
    scope: "/",
    display: "standalone",
    background_color: "#0e0c0b",
    theme_color: "#0e0c0b",
    lang: "en",
    dir: "ltr",
    categories: ["news", "magazines", "education"],
    icons: [
      { src: "/favicon.png", sizes: "256x256", type: "image/png", purpose: "any" },
    ],
  };
}
