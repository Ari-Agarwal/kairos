export const metadata = { title: "How Odds Work · Kairos" };

export default function MethodologyPage() {
  return (
    <div className="px-5 md:px-8 py-12 max-w-2xl mx-auto w-full">
      <h1 className="font-serif text-3xl text-text mb-2">How odds are calculated</h1>
      <p className="text-text-gray text-sm mb-8">What actually drives your reach / target / safety labels and the percentage shown on each card.</p>

      <div className="space-y-8 text-text-gray text-sm leading-relaxed">

        <section>
          <h2 className="text-text font-medium mb-2">The short version</h2>
          <p>
            Your odds come from a <span className="text-text">fixed formula and published admissions data</span>,
            not from AI. The same answers always give the same list. The numbers are estimates: we haven&apos;t
            checked them against real admissions decisions, so use them to balance your list, not to predict a result.
          </p>
        </section>

        <section>
          <h2 className="text-text font-medium mb-2">Where the data comes from</h2>
          <p>
            The U.S. Department of Education&apos;s College Scorecard. We use about 1,400 public and nonprofit
            four-year colleges that report how many applicants they admit, with their test score ranges, size,
            location, cost after aid, graduation rate and the subjects their graduates studied.
          </p>
        </section>

        <section>
          <h2 className="text-text font-medium mb-2">How the percentage is worked out</h2>
          <ol className="space-y-3 list-none">
            <li>
              <span className="text-text">1. Start with the admission rate.</span> We look at every year since 2018,
              count recent years more, and carry part of the trend forward. A college that gets harder each year
              starts lower than its last published number.
            </li>
            <li>
              <span className="text-text">2. Compare your numbers.</span>{" "}
              Your SAT or ACT is compared with the
              college&apos;s middle range. Your unweighted GPA is compared with our estimate of a typical admitted
              GPA, because colleges don&apos;t report theirs here. AP and IB classes count a little.
            </li>
            <li>
              <span className="text-text">3. Make small adjustments.</span> Computer science, engineering and nursing
              lower the odds at selective colleges, where those programs are often harder to enter. A family
              connection adds a little at private colleges.
            </li>
            <li>
              <span className="text-text">4. Cap the result.</span> At colleges that admit under 20% of applicants, no
              one gets odds above 34%, however strong their numbers. At colleges that admit under 40%, the most is 70%. Nobody gets more than 95% anywhere.
            </li>
          </ol>
          <p className="mt-3">
            With no GPA or test score, the odds describe an average applicant, and we mark them low confidence.
          </p>
        </section>

        <section>
          <h2 className="text-text font-medium mb-2">How colleges are chosen</h2>
          <p>
            Within each tier, we rank colleges by how well they fit your major, region, weather, size and setting,
            along with graduation rate, and cost if you said it matters. Colleges you name are always included.
            Activities, essays and recommendations aren&apos;t in the odds, because colleges judge those by reading them.
          </p>
          <p className="mt-3">
            If you type a request when you regenerate, AI reads it and turns it into settings, such as
            &ldquo;only in the Midwest&rdquo;. It never sets the odds.
          </p>
        </section>

        <section>
          <h2 className="text-text font-medium mb-2">What reach / target / safety mean</h2>
          <ul className="space-y-2">
            <li>
              <span className="text-text bg-red-tint px-2 py-0.5 rounded-full text-xs mr-2">Reach</span>
              Under 35%. Every college that admits fewer than 20% of applicants is here, whoever you are.
            </li>
            <li>
              <span className="text-text bg-amber-tint px-2 py-0.5 rounded-full text-xs mr-2">Target</span>
              From 35% to 70%. A realistic chance, not a promise.
            </li>
            <li>
              <span className="text-text bg-green-tint px-2 py-0.5 rounded-full text-xs mr-2">Safety</span>
              Over 70%. Colleges that admit under 40% of applicants are never here.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-text font-medium mb-2">What this is not</h2>
          <ul className="space-y-2">
            <li>
              It is not a statistical model trained on historical admissions outcomes from real applicants.
            </li>
            <li>
              It is not connected to any school&apos;s admissions office or Common App data.
            </li>
            <li>
              It does not have access to your essays, recommendations, or application materials.
            </li>
            <li>
              It can&apos;t see what a college is looking for in a particular year, or in-state and out-of-state differences.
            </li>
          </ul>
          <p className="mt-3">
            The percentage on each card is an estimate, not a prediction with known accuracy.
            Use it to build a strategically balanced list and to prioritize where to invest time, not as
            a guarantee of any outcome.
          </p>
        </section>

        <section>
          <h2 className="text-text font-medium mb-2">Seeing the reasoning</h2>
          <p>
            Tap any school card to open the detail view. The five factor panels, GPA comparison, course
            rigor, extracurricular strength, major fit, and social fit, show what we compared for that school. If a field was missing from your profile, the relevant
            factor will say so explicitly rather than filling in a guess.
          </p>
        </section>

        <section>
          <h2 className="text-text font-medium mb-2">How scholarship &ldquo;fit&rdquo; tiers work</h2>
          <p>
            Unlike admissions odds above, a scholarship&apos;s Strong Fit / Possible / Reach label is{" "}
            <span className="text-text">not AI-generated</span>, it&apos;s a plain rule check against the same
            profile fields (first-generation status, financial aid need, intended major, ROTC-style
            extracurriculars) matched against each scholarship&apos;s stated eligibility text. Strong Fit means
            two or more of those factors clearly line up; Possible means exactly one does; Reach means
            nothing in your profile confirms eligibility, which is a statement about missing information,
            not a claim that you don&apos;t qualify. This rule-based approach never hides a scholarship outright,
            since a missed match costs real money in a way a false one doesn&apos;t; always confirm the real
            requirements on the scholarship&apos;s official page before assuming a tier either way.
          </p>
        </section>

        <section>
          <h2 className="text-text font-medium mb-2">Where school photos and scholarship logos come from</h2>
          <p>
            College photos on your match cards and school pages, and sponsor logos on scholarship cards, are
            both pulled from Wikipedia&apos;s public API, free, no paid image service involved. Each lookup is
            checked against the school or organization name before it&apos;s used (a loose or ambiguous match is
            rejected rather than shown), and results are cached for 90 days since neither a campus photo nor
            an organization&apos;s logo changes often. When no matching image exists on Wikipedia, a school card
            falls back to a plainly-styled initial letter (dashed border, dimmer fill) rather than something
            that could be mistaken for a real photo; a scholarship card with no matching logo simply omits it.
          </p>
        </section>

      </div>
    </div>
  );
}
