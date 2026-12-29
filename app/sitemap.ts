import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://chipset-pied.vercel.app/",
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
