import { pageMetadata } from "@/lib/seo";
import { Overline } from "@/components/blocks/Overline";
import { clubCompetitions } from "@/lib/klubska-tekmovanja";

export const metadata = pageMetadata({
  title: "Klubska tekmovanja",
  description:
    "Rezultati klubskih tekmovanj Športnega društva Apnea Slovenija v dinamiki s plavutmi in brez plavuti.",
  path: "/klubska-tekmovanja",
});

export default function KlubskaTekmovanjaPage() {
  return (
    <section className="py-16 md:py-20">
      <div className="max-w-3xl mx-auto px-6">
        <Overline>Športno društvo Apnea Slovenija</Overline>
        <h1 className="text-[34px] md:text-[44px] font-bold leading-[1.1] tracking-[-0.02em] text-navy mb-12">
          Klubska tekmovanja
        </h1>

        {clubCompetitions.map((competition) => (
          <article key={competition.id} className="mb-16 last:mb-0">
            <h2 className="text-[26px] md:text-[32px] font-semibold leading-[1.2] text-navy mb-4">
              {competition.title}
            </h2>
            <dl className="font-body text-body space-y-1 mb-10">
              <div>
                <dt className="inline font-medium text-navy">Datum: </dt>
                <dd className="inline">{competition.dates}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-navy">Lokacije: </dt>
                <dd className="inline">{competition.locations.join(", ")}</dd>
              </div>
            </dl>

            {competition.categories.map((category) => (
              <div key={category.id} className="mb-10 last:mb-0">
                <h3 className="text-[20px] md:text-[22px] font-semibold text-navy mb-3">
                  {category.discipline} – {category.gender}
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full font-body text-[15px] text-body border-collapse">
                    <thead>
                      <tr className="border-b-2 border-navy/20 text-left text-navy">
                        <th scope="col" className="py-2 pr-4 w-16 font-medium">
                          Mesto
                        </th>
                        <th scope="col" className="py-2 pr-4 font-medium">
                          Ime in priimek
                        </th>
                        <th scope="col" className="py-2 text-right w-28 font-medium">
                          Rezultat
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {category.results.map((result, index) => (
                        <tr
                          key={`${result.name}-${index}`}
                          className="border-b border-navy/10"
                        >
                          <td className="py-2 pr-4 tabular-nums">{result.rank}.</td>
                          <td className="py-2 pr-4">{result.name}</td>
                          <td className="py-2 text-right tabular-nums">
                            {result.meters.toLocaleString("sl-SI")} m
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}
