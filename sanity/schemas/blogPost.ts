import { defineField, defineType } from "sanity";

export const blogPost = defineType({
  name: "blogPost",
  title: "Novica",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Naslov",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "slug",
      title: "URL slug",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "body",
      title: "Vsebina",
      type: "array",
      of: [
        { type: "block" },
        {
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              title: "Alt besedilo",
              type: "string",
            }),
            defineField({
              name: "caption",
              title: "Podnapis",
              type: "string",
            }),
          ],
        },
        {
          type: "object",
          name: "imagePair",
          title: "Kolaž fotk (2–6)",
          description:
            "Dve fotki druga ob drugi, enake višine, ali kolaž do 6 fotk. Pri 3 ali 6 fotkah so 3 v vrsti (na telefonu pri 6 po 2). Primerno za pokončne fotke.",
          fields: [
            defineField({
              name: "images",
              title: "Fotke",
              type: "array",
              of: [
                {
                  type: "image",
                  options: { hotspot: true },
                  fields: [
                    defineField({
                      name: "alt",
                      title: "Alt besedilo",
                      type: "string",
                    }),
                    defineField({
                      name: "caption",
                      title: "Podnapis",
                      type: "string",
                    }),
                  ],
                },
              ],
              validation: (Rule) => Rule.required().min(2).max(6),
            }),
          ],
          preview: {
            select: {
              first: "images.0.caption",
              media: "images.0",
            },
            prepare({ first, media }) {
              return {
                title: first || "Dve fotki skupaj",
                subtitle: "Kolaž fotk",
                media,
              };
            },
          },
        },
        {
          type: "object",
          name: "cta",
          title: "Poziv k dejanju (CTA)",
          fields: [
            defineField({
              name: "heading",
              title: "Naslov",
              type: "string",
            }),
            defineField({
              name: "text",
              title: "Besedilo",
              type: "string",
            }),
            defineField({
              name: "buttons",
              title: "Gumbi",
              type: "array",
              of: [
                {
                  type: "object",
                  fields: [
                    defineField({
                      name: "label",
                      title: "Besedilo gumba",
                      type: "string",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "href",
                      title: "Povezava",
                      type: "string",
                      validation: (Rule) => Rule.required(),
                    }),
                    defineField({
                      name: "variant",
                      title: "Slog",
                      type: "string",
                      options: {
                        list: [
                          { title: "Primarni (zlat)", value: "primary" },
                          { title: "Sekundarni (obroba)", value: "secondary" },
                        ],
                      },
                      initialValue: "primary",
                    }),
                  ],
                  preview: {
                    select: { title: "label", subtitle: "href" },
                  },
                },
              ],
            }),
          ],
          preview: {
            select: { title: "heading" },
            prepare({ title }) {
              return { title: title || "CTA", subtitle: "Poziv k dejanju" };
            },
          },
        },
        {
          type: "object",
          name: "guideSignup",
          title: "Prijava za priročnik",
          description:
            "Okence za ime in e-naslov. Stran bralcu samodejno pošlje izbrani priročnik.",
          fields: [
            defineField({
              name: "guide",
              title: "Priročnik",
              type: "string",
              options: {
                list: [{ title: "Trening statike v 8 tednih", value: "statika" }],
              },
              initialValue: "statika",
              validation: (Rule) => Rule.required(),
            }),
          ],
          preview: {
            select: { guide: "guide" },
            prepare({ guide }) {
              return {
                title: guide === "statika" ? "Priročnik: trening statike" : "Priročnik",
                subtitle: "Prijava za priročnik",
              };
            },
          },
        },
        {
          type: "object",
          name: "youtube",
          title: "YouTube Video",
          fields: [
            defineField({
              name: "videoId",
              title: "Video ID",
              type: "string",
              validation: (Rule) => Rule.required(),
            }),
          ],
          preview: {
            select: { videoId: "videoId" },
            prepare({ videoId }) {
              return {
                title: `YouTube: ${videoId}`,
                subtitle: "Video",
              };
            },
          },
        },
      ],
    }),
    defineField({
      name: "intro",
      title: "Uvodni povzetek",
      type: "text",
      rows: 3,
      description: "Kratek poudarjen uvod, prikazan pred naslovno fotografijo.",
    }),
    defineField({
      name: "featuredImage",
      title: "Naslovna slika",
      type: "image",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Alt besedilo",
          type: "string",
        }),
        defineField({
          name: "caption",
          title: "Podnapis",
          type: "string",
        }),
      ],
    }),
    defineField({
      name: "publishedAt",
      title: "Datum objave",
      type: "datetime",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "categories",
      title: "Kategorije",
      type: "array",
      of: [{ type: "string" }],
      options: {
        list: [
          { title: "Nasveti", value: "nasveti" },
          { title: "Reportaže", value: "reportaze" },
          { title: "Tečaji", value: "tecaji" },
          { title: "Tekmovanja", value: "tekmovanja" },
          { title: "Treningi", value: "treningi" },
        ],
      },
    }),
    defineField({
      name: "metaDescription",
      title: "Meta opis (SEO)",
      type: "string",
      validation: (Rule) => Rule.max(160),
    }),
  ],
  preview: {
    select: {
      title: "title",
      date: "publishedAt",
      media: "featuredImage",
    },
    prepare({ title, date, media }) {
      return {
        title,
        subtitle: date
          ? new Date(date).toLocaleDateString("sl-SI")
          : "Brez datuma",
        media,
      };
    },
  },
  orderings: [
    {
      title: "Datum objave (najnovejši najprej)",
      name: "publishedAtDesc",
      by: [{ field: "publishedAt", direction: "desc" }],
    },
  ],
});
