import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/rooms",
          "/about",
          "/gallery",
          "/contact",
          "/terms",
          "/privacy",
          "/house-rules",
          "/refund-policy",
          "/cookies",
          "/accessibility",
        ],
        disallow: [
          "/api/",
          "/student/",
          "/porter/",
          "/manager/",
          "/owner/",
          "/laundry/",
          "/admin/",
          "/*?*",
        ],
      },
      {
        userAgent: ["GPTBot", "Bytespider", "CCBot", "PerplexityBot", "Amazonbot", "meta-externalagent"],
        disallow: ["/"],
      },
    ],
  };
}
