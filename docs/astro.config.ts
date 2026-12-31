import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

const repository = "https://github.com/h3m8stle/pragmatic-drag-and-drop-sortable";

export default defineConfig({
  site: "https://h3m8stle.github.io",
  base: "/pragmatic-drag-and-drop-sortable",
  trailingSlash: "always",
  // Use the source of the package, so that it doesn't have to be built first
  vite: {
    resolve: {
      conditions: ["pragmatic-sortable-source", "module", "browser", "development|production"],
    },
  },
  integrations: [
    starlight({
      title: "Pragmatic Sortable",
      description:
        "A community package for Pragmatic drag and drop that sorts lists, grids, boards, tables and trees while dragging",
      logo: { src: "./src/assets/logo.svg", alt: "" },
      components: {
        Hero: "./src/overrides/Hero.astro",
        SocialIcons: "./src/overrides/SocialIcons.astro",
      },
      social: [{ icon: "github", label: "GitHub", href: repository }],
      editLink: { baseUrl: `${repository}/edit/main/docs/` },
      expressiveCode: {
        styleOverrides: {
          borderRadius: "10px",
          borderColor: "var(--sl-color-hairline)",
          codeBackground: "var(--panel)",
          frames: { frameBoxShadowCssValue: "none" },
          textMarkers: {
            markBackground: "var(--sl-color-accent-low)",
            markBorderColor: "transparent",
          },
        },
      },
      customCss: ["./src/styles/theme.css"],
      sidebar: [
        {
          label: "Start here",
          items: ["getting-started", "how-it-works"],
        },
        {
          label: "Guides",
          items: [
            "guides/layouts",
            "guides/multiple-lists",
            "guides/multiple-items",
            "guides/trees",
            "guides/virtual-lists",
            "guides/keyboard",
            "guides/move-menu",
            "guides/styling",
          ],
        },
        {
          label: "Examples",
          items: [
            { slug: "examples", label: "Overview" },
            "examples/board",
            "examples/agenda",
            "examples/palette",
            "examples/route",
            "examples/form",
            "examples/on-call",
            "examples/pages",
            "examples/reports",
          ],
        },
        { label: "Reference", items: ["api"] },
      ],
    }),
  ],
});
